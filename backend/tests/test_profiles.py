from datetime import date

import pytest
from conftest import CurrentTime
from factories import FOUR_HOURS, add_edition, add_entry, add_results
from fastapi.testclient import TestClient
from live_helpers import ONE_DAY, start
from sqlalchemy.orm import Session

from app.domain.types import StageState
from app.models import Edition, Rider, Team

OFFICIAL, PROVISIONAL = StageState.OFFICIAL, StageState.PROVISIONAL


def rider_named(edition: Edition, name: str) -> Rider:
    return next(entry.rider for entry in edition.entries if entry.rider.name == name)


@pytest.fixture
def classic(session: Session, tour: Edition) -> Edition:
    """An earlier, finished one-day race with the riders of the tour. B wins ahead of A and C."""
    edition = add_edition(session, "Test Classic", [OFFICIAL], start=date(2026, 5, 1))
    for name in "ABC":
        add_entry(session, edition, rider_named(tour, name))
    add_results(session, edition, 1, ("B", FOUR_HOURS), ("A", FOUR_HOURS), ("C", FOUR_HOURS + 9))
    return edition


@pytest.fixture
def new_team(session: Session) -> Team:
    team = Team(name="New Team", country_code="BE")
    session.add(team)
    session.flush()
    return team


def statistics(profile: dict) -> tuple[int, int | None, int]:
    return profile["stage_wins"], profile["best_stage_place"], profile["races_finished"]


@pytest.mark.parametrize("path", ["/riders/1", "/teams/1"])
def test_ACC_1_guest_must_sign_in_to_see_profiles(client: TestClient, path: str) -> None:
    assert client.get(f"/api/v1{path}").status_code == 401


@pytest.mark.parametrize("path", ["/riders/1", "/teams/1"])
def test_unknown_profile_does_not_exist(fan: TestClient, path: str) -> None:
    assert fan.get(f"/api/v1{path}").status_code == 404


def test_DEMO_7_profiles_have_the_country_with_its_flag(fan: TestClient, tour: Edition) -> None:
    rider = rider_named(tour, "A")
    belgium = {"name": "Belgium", "flag": "/flags/be.svg"}
    czechia = {"name": "Czechia", "flag": "/flags/cz.svg"}

    assert fan.get(f"/api/v1/riders/{rider.id}").json()["country"] == czechia
    team = fan.get(f"/api/v1/teams/{rider.current_team_id}").json()
    assert team["country"] == belgium
    assert [rider["country"] for rider in team["riders"]] == [czechia] * 3


@pytest.mark.parametrize(
    ("name", "expected"),
    [
        # The tour is still in progress, so only the one-day race counts as finished.
        ("A", (1, 1, 1)),
        ("B", (2, 1, 1)),
        ("C", (0, 3, 1)),
    ],
)
def test_STAT_2_rider_statistics(
    fan: TestClient,
    tour: Edition,
    classic: Edition,
    name: str,
    expected: tuple[int, int, int],
) -> None:
    profile = fan.get(f"/api/v1/riders/{rider_named(tour, name).id}").json()

    assert statistics(profile) == expected


@pytest.mark.parametrize(("name", "races_finished"), [("A", 1), ("C", 0)])
def test_STAT_3_race_counts_only_for_riders_who_finished_every_stage(
    fan: TestClient, session: Session, tour: Edition, name: str, races_finished: int
) -> None:
    tour.stages[2].state = OFFICIAL
    session.flush()
    add_results(session, tour, 3, ("A", FOUR_HOURS), ("B", FOUR_HOURS))

    profile = fan.get(f"/api/v1/riders/{rider_named(tour, name).id}").json()

    assert profile["races_finished"] == races_finished


def test_STAT_1_only_official_results_of_published_races_count(
    fan: TestClient, session: Session, tour: Edition
) -> None:
    rider = rider_named(tour, "B")
    draft = add_edition(session, "Draft", [StageState.SCHEDULED], is_published=False)
    add_entry(session, draft, rider)
    tour.stages[1].state = PROVISIONAL
    session.flush()

    profile = fan.get(f"/api/v1/riders/{rider.id}").json()

    # B won stage 2, which is not official now, and was second on stage 1.
    assert statistics(profile) == (0, 2, 0)
    assert [race["edition"]["name"] for race in profile["races"]] == ["Test Tour"]
    assert [stage["stage_number"] for stage in profile["races"][0]["stages"]] == [1]


def test_rider_races_have_the_place_and_stage_results(
    fan: TestClient, tour: Edition, classic: Edition
) -> None:
    profile = fan.get(f"/api/v1/riders/{rider_named(tour, 'A').id}").json()

    places = [
        (race["edition"]["name"], race["place"], race["after_stage"]) for race in profile["races"]
    ]
    assert places == [("Test Tour", 2, 2), ("Test Classic", 2, 1)]
    stages = [(stage["position"], stage["gap_seconds"]) for stage in profile["races"][0]["stages"]]
    assert stages == [(1, 0), (2, 20)]


def test_CLS_3_rider_who_left_keeps_earlier_results_without_a_place(
    fan: TestClient, tour: Edition
) -> None:
    [race] = fan.get(f"/api/v1/riders/{rider_named(tour, 'C').id}").json()["races"]

    assert race["place"] is None
    stages = [
        (stage["status"], stage["position"], stage["gap_seconds"]) for stage in race["stages"]
    ]
    assert stages == [("FINISHED", 3, 5), ("DNF", None, None)]


def test_RACE_9_results_stay_with_the_old_team_after_a_transfer(
    fan: TestClient, session: Session, tour: Edition, new_team: Team
) -> None:
    rider = rider_named(tour, "A")
    old_team_id = rider.current_team_id
    rider.current_team_id = new_team.id
    session.flush()

    profile = fan.get(f"/api/v1/riders/{rider.id}").json()
    assert profile["team"]["name"] == "New Team"
    assert profile["races"][0]["team"]["name"] == "Test Team"
    old = fan.get(f"/api/v1/teams/{old_team_id}").json()
    assert [rider["name"] for rider in old["riders"]] == ["B", "C"]


def test_STAT_4_team_keeps_what_its_riders_won_before_a_transfer(
    fan: TestClient, session: Session, tour: Edition, new_team: Team
) -> None:
    rider = rider_named(tour, "A")
    old_team_id = rider.current_team_id
    rider.current_team_id = new_team.id
    session.flush()

    old = fan.get(f"/api/v1/teams/{old_team_id}").json()
    # A won stage 1 and B stage 2, both for the old team.
    assert (old["stage_wins"], old["best_stage_place"]) == (2, 1)

    new = fan.get(f"/api/v1/teams/{new_team.id}").json()
    assert [rider["name"] for rider in new["riders"]] == ["A"]
    assert (new["stage_wins"], new["best_stage_place"], new["races"]) == (0, None, [])


def test_profile_knows_that_a_stage_has_ended(
    fan: TestClient, commissaire: TestClient, time: CurrentTime, tour: Edition
) -> None:
    assert start(commissaire, tour.stages[2]) == 204
    time.pass_seconds(ONE_DAY)

    profile = fan.get(f"/api/v1/riders/{rider_named(tour, 'A').id}").json()

    assert profile["races"][0]["edition"]["next_stage"]["state"] == "provisional"


def test_team_races_have_the_team_place_and_the_best_rider(
    fan: TestClient, session: Session, tour: Edition, classic: Edition
) -> None:
    tour.stages[1].state = PROVISIONAL
    session.flush()

    team = fan.get(f"/api/v1/teams/{tour.entries[0].team_id}").json()

    races = [
        (race["place"], race["best_rider"]["rider_name"], race["best_rider_place"])
        for race in team["races"]
    ]
    # After stage 1 of the tour A leads. A one-day race has no team classification (CLS-4).
    assert races == [(1, "A", 1), (None, "B", 1)]


def test_CLS_8_team_that_left_the_classification_has_no_place(
    fan: TestClient, tour: Edition
) -> None:
    [race] = fan.get(f"/api/v1/teams/{tour.entries[0].team_id}").json()["races"]

    # Only two riders finished stage 2.
    assert (race["place"], race["after_stage"]) == (None, 2)
    assert race["best_rider"]["rider_name"] == "B"


def test_rider_without_a_team(fan: TestClient, session: Session, tour: Edition) -> None:
    rider = rider_named(tour, "A")
    rider.current_team_id = None
    session.flush()

    assert fan.get(f"/api/v1/riders/{rider.id}").json()["team"] is None
