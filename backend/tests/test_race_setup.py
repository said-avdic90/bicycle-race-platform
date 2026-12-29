"""What an organiser can do with a race before it starts, through the API."""

from typing import Any

import pytest
from conftest import CurrentTime, sign_in
from factories import add_edition
from fastapi import FastAPI
from fastapi.testclient import TestClient
from httpx2 import Response
from review_helpers import role_browser
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.domain.types import Role, StageState
from app.models import Edition, Waypoint

SCHEDULED = StageState.SCHEDULED
SPRINT = {"kind": "sprint", "category": None, "kilometre": 40}
CLIMB = {"kind": "climb", "category": 1, "kilometre": 90.5}
UNKNOWN_ID = 999_999
EVERYONE_ELSE = [None, *(role for role in Role if role is not Role.ORGANISER)]


@pytest.fixture
def organiser(app: FastAPI, session: Session, time: CurrentTime) -> TestClient:
    return sign_in(app, session, Role.ORGANISER)


@pytest.fixture
def other_organiser(app: FastAPI, session: Session) -> TestClient:
    return sign_in(app, session, Role.ORGANISER)


def race_form(name: str = "New Tour", type_: str = "multi_stage") -> dict[str, Any]:
    return {"name": name, "type": type_}


def stage_form(day: str = "2026-07-01", **changes: object) -> dict[str, Any]:
    return {"date": day, "type": "flat", "distance_km": 150, "waypoints": [], **changes}


def create_race(browser: TestClient, type_: str = "multi_stage") -> int:
    answer = browser.post("/api/v1/editions", json=race_form(type_=type_))
    assert answer.status_code == 201
    return answer.json()["id"]


def add_stage(browser: TestClient, edition_id: int, day: str, **changes: object) -> Response:
    return browser.post(f"/api/v1/editions/{edition_id}/stages", json=stage_form(day, **changes))


def create_tour(browser: TestClient, *days: str) -> int:
    edition_id = create_race(browser)
    for day in days:
        assert add_stage(browser, edition_id, day).status_code == 204
    return edition_id


def own_race(browser: TestClient, edition_id: int) -> dict[str, Any]:
    return browser.get(f"/api/v1/me/editions/{edition_id}").json()


def stages(browser: TestClient, edition_id: int) -> list[tuple[int, str]]:
    return [(row["number"], row["date"]) for row in own_race(browser, edition_id)["stages"]]


def stage_id(browser: TestClient, edition_id: int, number: int) -> int:
    return own_race(browser, edition_id)["stages"][number - 1]["id"]


def publish(session: Session, edition_id: int) -> None:
    session.get_one(Edition, edition_id).is_published = True
    session.flush()


def every_change(browser: TestClient, edition: Edition) -> list[int]:
    """The status codes of all requests that change a race."""
    stage = edition.stages[0]
    answers = [
        browser.patch(f"/api/v1/editions/{edition.id}", json=race_form()),
        browser.post(f"/api/v1/editions/{edition.id}/stages", json=stage_form()),
        browser.patch(f"/api/v1/stages/{stage.id}", json=stage_form()),
        browser.delete(f"/api/v1/stages/{stage.id}"),
    ]
    return [answer.status_code for answer in answers]


# Access


@pytest.mark.parametrize("role", EVERYONE_ELSE, ids=lambda role: role or "guest")
def test_ACC_1_only_organisers_set_up_races(
    app: FastAPI, session: Session, tour: Edition, role: Role | None
) -> None:
    browser = role_browser(app, session, tour, role)
    refused = 403 if role else 401

    assert every_change(browser, tour) == [refused] * 4
    assert browser.post("/api/v1/editions", json=race_form()).status_code == refused
    assert browser.get("/api/v1/me/editions").status_code == refused
    assert browser.get(f"/api/v1/me/editions/{tour.id}").status_code == refused


def test_ACC_5_organiser_cannot_change_a_published_race_of_someone_else(
    organiser: TestClient, session: Session
) -> None:
    edition = add_edition(session, "Not Mine", [SCHEDULED, SCHEDULED])

    assert every_change(organiser, edition) == [403] * 4
    assert organiser.get(f"/api/v1/me/editions/{edition.id}").status_code == 403
    assert organiser.get("/api/v1/me/editions").json() == []


def test_RACE_1_draft_of_someone_else_does_not_exist(
    organiser: TestClient, session: Session
) -> None:
    edition = add_edition(session, "Secret", [SCHEDULED, SCHEDULED], is_published=False)

    assert every_change(organiser, edition) == [404] * 4
    assert organiser.get(f"/api/v1/me/editions/{edition.id}").status_code == 404
    assert organiser.get("/api/v1/me/editions").json() == []


def test_RACE_1_new_race_is_a_draft_that_nobody_else_sees(
    organiser: TestClient, other_organiser: TestClient, commissaire: TestClient
) -> None:
    edition_id = create_tour(organiser, "2026-07-01")
    draft_stage = stage_id(organiser, edition_id, 1)

    (listed,) = organiser.get("/api/v1/me/editions").json()
    assert (listed["id"], listed["is_published"], listed["can_edit"]) == (edition_id, False, True)
    for browser in (other_organiser, commissaire):
        assert browser.get(f"/api/v1/editions/{edition_id}").status_code == 404
        assert browser.get(f"/api/v1/stages/{draft_stage}").status_code == 404
        assert browser.get("/api/v1/editions").json()["upcoming"] == []
        assert browser.get("/api/v1/home").json()["upcoming"] == []


# The race


def test_race_has_the_name_and_type_from_the_form(organiser: TestClient) -> None:
    edition_id = create_race(organiser)
    path = f"/api/v1/editions/{edition_id}"

    assert organiser.patch(path, json=race_form("  Lake Classic ", "one_day")).status_code == 204

    race = own_race(organiser, edition_id)
    assert (race["name"], race["type"]) == ("Lake Classic", "one_day")
    assert (race["year"], race["start_date"], race["stages"]) == (None, None, [])


def test_race_needs_a_name(organiser: TestClient) -> None:
    edition_id = create_race(organiser)

    assert organiser.post("/api/v1/editions", json=race_form("  ")).status_code == 422
    path = f"/api/v1/editions/{edition_id}"
    assert organiser.patch(path, json=race_form("  ")).status_code == 422
    assert [race["name"] for race in organiser.get("/api/v1/me/editions").json()] == ["New Tour"]


def test_own_races_are_listed_from_the_latest(organiser: TestClient) -> None:
    june = create_tour(organiser, "2026-06-20")
    august = create_tour(organiser, "2026-08-20")
    without_stages = create_race(organiser)

    listed = [race["id"] for race in organiser.get("/api/v1/me/editions").json()]

    assert listed == [without_stages, august, june]


def test_unknown_race_or_stage(organiser: TestClient) -> None:
    assert organiser.get(f"/api/v1/me/editions/{UNKNOWN_ID}").status_code == 404
    path = f"/api/v1/editions/{UNKNOWN_ID}"
    assert organiser.patch(path, json=race_form()).status_code == 404
    assert add_stage(organiser, UNKNOWN_ID, "2026-07-01").status_code == 404
    path = f"/api/v1/stages/{UNKNOWN_ID}"
    assert organiser.patch(path, json=stage_form()).status_code == 404
    assert organiser.delete(path).status_code == 404


def test_RACE_2_one_day_race_has_exactly_one_stage(organiser: TestClient) -> None:
    edition_id = create_race(organiser, "one_day")

    assert add_stage(organiser, edition_id, "2026-07-01").status_code == 204
    assert add_stage(organiser, edition_id, "2026-07-02").status_code == 409

    assert stages(organiser, edition_id) == [(1, "2026-07-01")]


def test_RACE_2_race_with_two_stages_cannot_become_one_day(organiser: TestClient) -> None:
    edition_id = create_tour(organiser, "2026-07-01", "2026-07-02")
    path = f"/api/v1/editions/{edition_id}"

    assert organiser.patch(path, json=race_form(type_="one_day")).status_code == 409
    organiser.delete(f"/api/v1/stages/{stage_id(organiser, edition_id, 2)}")
    assert organiser.patch(path, json=race_form(type_="one_day")).status_code == 204


def test_RACE_2_only_a_draft_can_be_without_stages(organiser: TestClient, session: Session) -> None:
    draft, published = (create_tour(organiser, "2026-07-01", "2026-07-02") for _ in range(2))
    publish(session, published)

    def remove_first_stage(edition_id: int) -> int:
        path = f"/api/v1/stages/{stage_id(organiser, edition_id, 1)}"
        return organiser.delete(path).status_code

    assert [remove_first_stage(draft), remove_first_stage(draft)] == [204, 204]
    assert [remove_first_stage(published), remove_first_stage(published)] == [204, 409]
    assert stages(organiser, draft) == []
    assert stages(organiser, published) == [(1, "2026-07-02")]


# Stages


def test_RACE_3_stages_are_numbered_by_date(organiser: TestClient, session: Session) -> None:
    edition_id = create_tour(organiser, "2026-07-03", "2026-07-01", "2026-07-05")
    assert stages(organiser, edition_id) == [
        (1, "2026-07-01"),
        (2, "2026-07-03"),
        (3, "2026-07-05"),
    ]

    first = stage_id(organiser, edition_id, 1)
    moved = organiser.patch(f"/api/v1/stages/{first}", json=stage_form("2026-07-04"))
    assert moved.status_code == 204
    assert stages(organiser, edition_id) == [
        (1, "2026-07-03"),
        (2, "2026-07-04"),
        (3, "2026-07-05"),
    ]
    assert stage_id(organiser, edition_id, 2) == first

    organiser.delete(f"/api/v1/stages/{first}")
    assert stages(organiser, edition_id) == [(1, "2026-07-03"), (2, "2026-07-05")]
    # The database checks at the end of a transaction that every number is used once.
    session.execute(text("SET CONSTRAINTS ALL IMMEDIATE"))


def test_RACE_3_stages_on_the_same_day_keep_their_order(organiser: TestClient) -> None:
    edition_id = create_tour(organiser, "2026-07-01")
    add_stage(organiser, edition_id, "2026-07-01", distance_km=90)
    add_stage(organiser, edition_id, "2026-07-01", distance_km=80)

    distances = [stage["distance_km"] for stage in own_race(organiser, edition_id)["stages"]]

    assert distances == [150, 90, 80]


def test_RACE_3_year_comes_from_the_first_stage(organiser: TestClient) -> None:
    edition_id = create_tour(organiser, "2028-01-01", "2027-12-31")
    assert own_race(organiser, edition_id)["year"] == 2027

    organiser.delete(f"/api/v1/stages/{stage_id(organiser, edition_id, 1)}")
    assert own_race(organiser, edition_id)["year"] == 2028


@pytest.mark.parametrize(
    ("distance", "status"),
    [(0.1, 204), (400, 204), (400.04, 204), (400.1, 422), (0, 422), (0.04, 422), (-5, 422)],
)
def test_RACE_3_distance(organiser: TestClient, distance: float, status: int) -> None:
    edition_id = create_race(organiser)

    answer = add_stage(organiser, edition_id, "2026-07-01", distance_km=distance)

    assert answer.status_code == status
    assert len(stages(organiser, edition_id)) == (1 if status == 204 else 0)


def test_RACE_4_sprints_and_climbs_come_with_the_stage(
    organiser: TestClient, session: Session
) -> None:
    edition_id = create_race(organiser)
    add_stage(organiser, edition_id, "2026-07-01", waypoints=[CLIMB, SPRINT])
    assert waypoints(organiser, edition_id) == [("sprint", None, 40), ("climb", 1, 90.5)]

    path = f"/api/v1/stages/{stage_id(organiser, edition_id, 1)}"
    climb = {**CLIMB, "category": 3}
    assert organiser.patch(path, json=stage_form(waypoints=[climb])).status_code == 204
    assert waypoints(organiser, edition_id) == [("climb", 3, 90.5)]

    assert organiser.delete(path).status_code == 204
    assert session.scalars(select(Waypoint)).all() == []


def waypoints(browser: TestClient, edition_id: int) -> list[tuple[str, int | None, float]]:
    (stage,) = own_race(browser, edition_id)["stages"]
    return [(one["kind"], one["category"], one["kilometre"]) for one in stage["waypoints"]]


@pytest.mark.parametrize(
    "invalid",
    [
        [{**SPRINT, "kilometre": 0}],
        [{**SPRINT, "kilometre": 150}],
        # Rounded to one decimal, this is the finish.
        [{**SPRINT, "kilometre": 149.96}],
        [{**SPRINT, "category": 2}],
        [{**CLIMB, "category": None}],
        [{**CLIMB, "category": 4}],
        [SPRINT, {**CLIMB, "kilometre": 40.01}],
    ],
)
def test_RACE_4_impossible_sprints_and_climbs_change_nothing(
    organiser: TestClient, invalid: list[dict[str, Any]]
) -> None:
    edition_id = create_race(organiser)
    add_stage(organiser, edition_id, "2026-07-01", waypoints=[SPRINT])
    path = f"/api/v1/stages/{stage_id(organiser, edition_id, 1)}"

    changed = organiser.patch(path, json=stage_form("2026-07-09", waypoints=invalid))
    added = add_stage(organiser, edition_id, "2026-07-02", waypoints=invalid)

    assert (changed.status_code, added.status_code) == (422, 422)
    assert stages(organiser, edition_id) == [(1, "2026-07-01")]
    assert waypoints(organiser, edition_id) == [("sprint", None, 40)]


# The lock


def test_RACE_5_published_race_can_change_until_it_starts(
    organiser: TestClient, commissaire: TestClient, session: Session
) -> None:
    edition_id = create_tour(organiser, "2026-07-01")
    publish(session, edition_id)
    path = f"/api/v1/stages/{stage_id(organiser, edition_id, 1)}"

    assert organiser.patch(path, json=stage_form("2026-07-08")).status_code == 204

    public = commissaire.get(f"/api/v1/editions/{edition_id}").json()
    assert public["start_date"] == "2026-07-08"


@pytest.mark.parametrize("state", [StageState.LIVE, StageState.PROVISIONAL, StageState.OFFICIAL])
def test_RACE_5_race_is_locked_once_its_first_stage_starts(
    organiser: TestClient,
    session: Session,
    state: StageState,
) -> None:
    edition_id = create_tour(organiser, "2026-07-01", "2026-07-02")
    before = own_race(organiser, edition_id)
    edition = session.get_one(Edition, edition_id)
    edition.is_published = True
    edition.stages[0].state = state
    session.flush()

    assert every_change(organiser, edition) == [409] * 4
    # Later stages are locked too.
    later = f"/api/v1/stages/{edition.stages[1].id}"
    assert organiser.patch(later, json=stage_form()).status_code == 409
    after = own_race(organiser, edition_id)
    assert after["can_edit"] is False
    assert stages(organiser, edition_id) == [(1, "2026-07-01"), (2, "2026-07-02")]
    assert (after["name"], after["year"]) == (before["name"], before["year"])
