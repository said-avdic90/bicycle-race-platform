"""What riders and team staff see about their own races. Expected values are worked out by hand."""

from datetime import date

import pytest
from conftest import CurrentTime, sign_in
from factories import FOUR_HOURS, add_edition, add_entries, add_entry, add_results
from fastapi import FastAPI
from fastapi.testclient import TestClient
from live_helpers import ONE_DAY, start
from sqlalchemy.orm import Session

from app.domain.types import RiderType, Role, StageState
from app.models import Edition, Rider, Stage, Team

OFFICIAL, PROVISIONAL, SCHEDULED = (
    StageState.OFFICIAL,
    StageState.PROVISIONAL,
    StageState.SCHEDULED,
)
PANELS = {"/api/v1/me/races": Role.RIDER, "/api/v1/me/team": Role.TEAM_STAFF}


def rider_named(edition: Edition, name: str) -> Rider:
    return next(entry.rider for entry in edition.entries if entry.rider.name == name)


@pytest.fixture
def team(session: Session) -> Team:
    team = Team(name="Quiet Team", country_code="BE")
    session.add(team)
    session.flush()
    return team


@pytest.fixture
def rider(session: Session, team: Team) -> Rider:
    """A rider who is not in any race yet."""
    rider = Rider(
        name="Quiet Rider",
        birth_date=date(1996, 1, 1),
        type=RiderType.CLIMBER,
        current_team_id=team.id,
        country_code="CZ",
    )
    session.add(rider)
    session.flush()
    return rider


def my_races(app: FastAPI, session: Session, rider: Rider) -> dict:
    return sign_in(app, session, Role.RIDER, rider_id=rider.id).get("/api/v1/me/races").json()


def my_team(app: FastAPI, session: Session, team_id: int) -> dict:
    return sign_in(app, session, Role.TEAM_STAFF, team_id=team_id).get("/api/v1/me/team").json()


@pytest.mark.parametrize("path", PANELS)
@pytest.mark.parametrize("role", [None, *Role], ids=lambda role: role or "guest")
def test_ACC_1_each_panel_is_for_one_role(
    app: FastAPI, session: Session, rider: Rider, team: Team, path: str, role: Role | None
) -> None:
    links = {Role.RIDER: {"rider_id": rider.id}, Role.TEAM_STAFF: {"team_id": team.id}}
    browser = sign_in(app, session, role, **links.get(role, {})) if role else TestClient(app)

    if role is PANELS[path]:
        expected = 200
    else:
        expected = 403 if role else 401
    assert browser.get(path).status_code == expected


def test_ACC_6_rider_sees_their_place_gap_and_stages(
    app: FastAPI, session: Session, tour: Edition
) -> None:
    panel = my_races(app, session, rider_named(tour, "A"))

    # A has 8:00:20 minus 16 bonus seconds, B has 8:00:00 minus 16.
    current = panel["current"]
    assert panel["rider"]["name"] == "A"
    assert (current["edition"]["name"], current["after_stage"]) == ("Test Tour", 2)
    assert (current["place"], current["gap_seconds"], current["best_stage_place"]) == (2, 20, 1)
    stages = [
        (stage["stage_number"], stage["position"], stage["gap_seconds"], stage["general_place"])
        for stage in current["stages"]
    ]
    assert stages == [(1, 1, 0, 1), (2, 2, 20, 2)]
    assert {stage["stage_type"] for stage in current["stages"]} == {"hilly"}


def test_CLS_3_rider_who_left_keeps_places_from_before(
    app: FastAPI, session: Session, tour: Edition
) -> None:
    current = my_races(app, session, rider_named(tour, "C"))["current"]

    assert (current["place"], current["gap_seconds"], current["best_stage_place"]) == (
        None,
        None,
        3,
    )
    stages = [(stage["status"], stage["general_place"]) for stage in current["stages"]]
    assert stages == [("FINISHED", 3), ("DNF", None)]


def test_STG_4_place_goes_back_while_a_stage_is_reopened(
    app: FastAPI, session: Session, tour: Edition
) -> None:
    tour.stages[1].state = PROVISIONAL
    session.flush()

    current = my_races(app, session, rider_named(tour, "B"))["current"]

    # After stage 1, A has 10 bonus seconds and B has 6.
    assert (current["after_stage"], current["place"], current["gap_seconds"]) == (1, 2, 4)
    assert [stage["stage_number"] for stage in current["stages"]] == [1]


def test_STG_4_later_stage_has_no_general_place_without_the_earlier_one(
    app: FastAPI, session: Session, tour: Edition
) -> None:
    tour.stages[0].state = PROVISIONAL
    session.flush()

    current = my_races(app, session, rider_named(tour, "B"))["current"]

    assert (current["after_stage"], current["place"], current["gap_seconds"]) == (0, None, None)
    # Stage 2 is still official, so its result stays.
    stages = [(stage["position"], stage["general_place"]) for stage in current["stages"]]
    assert stages == [(1, None)]


@pytest.fixture
def classic(session: Session) -> Edition:
    """A one-day race that B wins, with A in the same group and C nine seconds later."""
    edition = add_edition(session, "Test Classic", [OFFICIAL])
    add_entries(session, edition, "A", "B", "C")
    add_results(session, edition, 1, ("B", FOUR_HOURS), ("A", FOUR_HOURS), ("C", FOUR_HOURS + 9))
    return edition


def test_CLS_4_gap_in_a_one_day_race_is_without_bonuses(
    app: FastAPI, session: Session, classic: Edition
) -> None:
    current = my_races(app, session, rider_named(classic, "C"))["current"]
    # The winner has four bonus seconds more than C in a multi-stage race, but not here.
    assert (current["place"], current["gap_seconds"]) == (3, 9)

    team = my_team(app, session, classic.entries[0].team_id)["current"]
    assert (team["place"], team["stage_wins"], team["best_stage_place"]) == (None, 1, 1)
    riders = [(rider["place"], rider["gap_seconds"]) for rider in team["riders"]]
    assert riders == [(1, 0), (2, 0), (3, 9)]


def test_ACC_6_team_staff_see_all_their_riders(
    app: FastAPI, session: Session, tour: Edition
) -> None:
    team_id = tour.entries[0].team_id
    add_entries(session, tour, "D", team="Other Team")

    panel = my_team(app, session, team_id)

    current = panel["current"]
    assert panel["team"]["name"] == "Test Team"
    assert (current["stage_wins"], current["best_stage_place"]) == (2, 1)
    assert current["still_racing"] == 2
    riders = [
        (
            rider["entry"]["rider_name"],
            rider["stage_place"],
            rider["place"],
            rider["gap_seconds"],
            rider["left_on_stage"],
            rider["left_with_status"],
        )
        for rider in current["riders"]
    ]
    assert riders == [
        ("B", 1, 1, 0, None, None),
        ("A", 2, 2, 20, None, None),
        ("C", None, None, None, 2, "DNF"),
    ]


def test_STG_4_team_goes_back_while_a_stage_is_reopened(
    app: FastAPI, session: Session, tour: Edition
) -> None:
    tour.stages[1].state = PROVISIONAL
    session.flush()

    current = my_team(app, session, tour.entries[0].team_id)["current"]

    assert (current["after_stage"], current["place"], current["still_racing"]) == (1, 1, 3)
    assert [rider["stage_place"] for rider in current["riders"]] == [1, 2, 3]


def test_everyone_is_still_racing_before_the_first_result(
    app: FastAPI, session: Session, rider: Rider, team: Team
) -> None:
    add_entry(session, add_edition(session, "Next", [SCHEDULED, SCHEDULED]), rider)

    current = my_team(app, session, team.id)["current"]

    assert (current["after_stage"], current["still_racing"]) == (0, 1)
    assert [row["place"] for row in current["riders"]] == [None]


def test_CLS_8_team_with_two_finishers_has_no_place(
    app: FastAPI, session: Session, tour: Edition
) -> None:
    assert my_team(app, session, tour.entries[0].team_id)["current"]["place"] is None


def test_RACE_9_riders_stay_with_the_old_team_after_a_transfer(
    app: FastAPI, session: Session, tour: Edition, team: Team
) -> None:
    old_team_id = tour.entries[0].team_id
    rider_named(tour, "A").current_team_id = team.id
    session.flush()

    old = my_team(app, session, old_team_id)["current"]
    assert [rider["entry"]["rider_name"] for rider in old["riders"]] == ["B", "A", "C"]
    assert my_team(app, session, team.id)["current"] is None


def test_panels_are_empty_without_a_published_race(
    app: FastAPI, session: Session, rider: Rider, team: Team
) -> None:
    draft = add_edition(session, "Draft", [SCHEDULED], is_published=False)
    add_entry(session, draft, rider)

    for panel in (my_races(app, session, rider), my_team(app, session, team.id)):
        assert (panel["current"], panel["other_races"]) == (None, [])


@pytest.mark.parametrize(
    ("left_out", "current", "others"),
    [
        ([], "Active", ["Late", "Next", "Last", "First"]),
        (["Active"], "Last", ["Late", "Next", "First"]),
        (["Active", "Last", "First"], "Next", ["Late"]),
    ],
)
def test_ACC_6_active_race_comes_first_then_the_last_finished_then_the_next(
    app: FastAPI,
    session: Session,
    rider: Rider,
    team: Team,
    left_out: list[str],
    current: str,
    others: list[str],
) -> None:
    races = {
        "First": ([OFFICIAL], date(2026, 3, 1)),
        "Last": ([OFFICIAL], date(2026, 4, 1)),
        "Active": ([OFFICIAL, SCHEDULED], date(2026, 2, 1)),
        "Next": ([SCHEDULED], date(2026, 8, 1)),
        "Late": ([SCHEDULED], date(2026, 9, 1)),
    }
    for name, (states, first_day) in races.items():
        if name not in left_out:
            add_entry(session, add_edition(session, name, states, start=first_day), rider)

    for panel in (my_races(app, session, rider), my_team(app, session, team.id)):
        assert panel["current"]["edition"]["name"] == current
        # The latest first, as on the profiles.
        assert [race["edition"]["name"] for race in panel["other_races"]] == others


def test_race_that_has_just_ended_is_not_shown_as_live(
    app: FastAPI, session: Session, commissaire: TestClient, stage: Stage, time: CurrentTime
) -> None:
    assert start(commissaire, stage) == 204
    time.pass_seconds(ONE_DAY)

    panel = my_races(app, session, stage.edition.entries[0].rider)

    assert panel["current"]["edition"]["next_stage"]["state"] == "provisional"
