from datetime import date

import pytest
from conftest import CurrentTime, sign_in
from factories import FOUR_HOURS, add_edition, add_entry, add_results
from fastapi import FastAPI
from fastapi.testclient import TestClient
from live_helpers import ONE_DAY, start
from sqlalchemy.orm import Session

from app.domain.types import Role, StageState
from app.models import Edition, Rider, Stage, Team

URL = "/api/v1/me/favourites"
OFFICIAL, PROVISIONAL, SCHEDULED = (
    StageState.OFFICIAL,
    StageState.PROVISIONAL,
    StageState.SCHEDULED,
)
NOTHING = {"riders": [], "teams": [], "races": []}


def rider_named(edition: Edition, name: str) -> Rider:
    return next(entry.rider for entry in edition.entries if entry.rider.name == name)


def names(favourites: dict) -> tuple[list[str], list[str], list[str]]:
    return (
        [row["rider"]["name"] for row in favourites["riders"]],
        [row["team"]["name"] for row in favourites["teams"]],
        [edition["name"] for edition in favourites["races"]],
    )


@pytest.mark.parametrize("role", [None, *Role], ids=lambda role: role or "guest")
def test_ACC_1_only_fans_have_favourites(
    app: FastAPI, session: Session, tour: Edition, role: Role | None
) -> None:
    entry = tour.entries[0]
    links = {Role.RIDER: {"rider_id": entry.rider_id}, Role.TEAM_STAFF: {"team_id": entry.team_id}}
    browser = sign_in(app, session, role, **links.get(role, {})) if role else TestClient(app)
    one = f"{URL}/rider/{entry.rider_id}"

    answers = {browser.get(URL).status_code, browser.put(one).status_code}
    answers.add(browser.delete(one).status_code)

    if role is Role.FAN:
        assert answers == {200, 204}
    else:
        assert answers == {403 if role else 401}


def test_ACC_8_fan_saves_and_removes_a_rider_a_team_and_a_race(
    fan: TestClient, tour: Edition
) -> None:
    entry = tour.entries[0]
    targets = [f"rider/{entry.rider_id}", f"team/{entry.team_id}", f"race/{tour.race_id}"]
    assert fan.get(URL).json() == NOTHING

    # The second time changes nothing.
    for target in targets * 2:
        assert fan.put(f"{URL}/{target}").status_code == 204
    assert names(fan.get(URL).json()) == (["A"], ["Test Team"], ["Test Tour"])

    assert fan.delete(f"{URL}/{targets[0]}").status_code == 204
    assert names(fan.get(URL).json()) == ([], ["Test Team"], ["Test Tour"])
    for target in targets:
        assert fan.delete(f"{URL}/{target}").status_code == 204
    assert fan.get(URL).json() == NOTHING


def test_favourites_belong_to_one_fan(
    app: FastAPI, session: Session, fan: TestClient, tour: Edition
) -> None:
    other = sign_in(app, session, Role.FAN)
    one = f"{URL}/race/{tour.race_id}"
    fan.put(one)

    assert other.get(URL).json() == NOTHING
    other.delete(one)
    assert names(fan.get(URL).json()) == ([], [], ["Test Tour"])


@pytest.mark.parametrize("kind", ["rider", "team", "race"])
def test_unknown_favourite_does_not_exist(fan: TestClient, kind: str) -> None:
    assert fan.put(f"{URL}/{kind}/1").status_code == 404


def test_ACC_8_draft_cannot_be_a_favourite(fan: TestClient, session: Session) -> None:
    draft = add_edition(session, "Draft", [SCHEDULED], is_published=False)

    assert fan.put(f"{URL}/race/{draft.race_id}").status_code == 404
    assert fan.put(f"{URL}/stage/1").status_code == 422


def standing_of(fan: TestClient, kind: str, favourite_id: int) -> tuple:
    fan.put(f"{URL}/{kind}/{favourite_id}")
    [row] = fan.get(URL).json()[f"{kind}s"]
    standing = row["standing"]
    return (
        standing["edition"]["name"],
        standing["after_stage"],
        standing["place"],
        standing["left_on_stage"],
        standing["left_with_status"],
    )


def test_ACC_8_favourites_come_with_their_official_place(
    fan: TestClient, session: Session, tour: Edition
) -> None:
    # B leads after stage 2, and C did not finish it.
    assert standing_of(fan, "rider", rider_named(tour, "B").id) == ("Test Tour", 2, 1, None, None)
    fan.delete(f"{URL}/rider/{rider_named(tour, 'B').id}")
    assert standing_of(fan, "rider", rider_named(tour, "C").id) == ("Test Tour", 2, None, 2, "DNF")

    # Two finishers are not enough for the team classification (CLS-8), but stage 1 had three.
    team_id = tour.entries[0].team_id
    assert standing_of(fan, "team", team_id) == ("Test Tour", 2, None, None, None)
    tour.stages[1].state = PROVISIONAL
    session.flush()
    assert standing_of(fan, "team", team_id) == ("Test Tour", 1, 1, None, None)


def test_ACC_8_favourite_shows_the_active_race_first(
    fan: TestClient, session: Session, tour: Edition
) -> None:
    rider = rider_named(tour, "A")
    classic = add_edition(session, "Classic", [OFFICIAL], start=date(2026, 7, 1))
    add_entry(session, classic, rider)
    add_results(session, classic, 1, ("A", FOUR_HOURS))
    assert standing_of(fan, "rider", rider.id)[:3] == ("Test Tour", 2, 2)

    tour.is_published = False
    session.flush()

    assert standing_of(fan, "rider", rider.id)[:3] == ("Classic", 1, 1)


def test_favourite_outside_every_race_has_no_standing(fan: TestClient, session: Session) -> None:
    team = Team(name="Quiet Team", country_code="BE")
    session.add(team)
    session.flush()
    fan.put(f"{URL}/team/{team.id}")

    assert fan.get(URL).json()["teams"] == [
        {"team": {"id": team.id, "name": "Quiet Team"}, "standing": None}
    ]


def test_race_that_has_just_ended_is_not_shown_as_live(
    fan: TestClient, commissaire: TestClient, stage: Stage, time: CurrentTime
) -> None:
    assert start(commissaire, stage) == 204
    fan.put(f"{URL}/race/{stage.edition.race_id}")
    time.pass_seconds(ONE_DAY)

    [race] = fan.get(URL).json()["races"]

    assert race["next_stage"]["state"] == "provisional"


def test_ACC_8_race_stays_a_favourite_in_later_years(
    fan: TestClient, session: Session, tour: Edition
) -> None:
    fan.put(f"{URL}/race/{tour.race_id}")
    next_year = add_edition(session, "Other", [SCHEDULED], start=date(2027, 6, 12))
    next_year.race_id, next_year.year = tour.race_id, 2027
    for stage in tour.stages:
        stage.state = OFFICIAL
    session.flush()

    # The finished edition comes before the one that has not started (ACC-6).
    [race] = fan.get(URL).json()["races"]
    assert race["year"] == 2026

    next_year.stages[0].state = StageState.LIVE
    session.flush()
    [race] = fan.get(URL).json()["races"]
    assert (race["name"], race["year"]) == ("Test Tour", 2027)


def test_favourites_are_in_the_order_of_their_names(
    fan: TestClient, session: Session, tour: Edition
) -> None:
    older = add_edition(session, "A Classic", [OFFICIAL], start=date(2026, 1, 1))
    for name in "CAB":
        fan.put(f"{URL}/rider/{rider_named(tour, name).id}")
    for edition in (tour, older):
        fan.put(f"{URL}/race/{edition.race_id}")

    assert names(fan.get(URL).json()) == (["A", "B", "C"], [], ["A Classic", "Test Tour"])
