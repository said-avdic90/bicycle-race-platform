from datetime import UTC, date, datetime

import pytest
from factories import FOUR_HOURS, add_edition, add_entries, add_results, entry_id
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.domain.edition_status import count_public_stages
from app.domain.types import StageState, WaypointKind
from app.models import Edition, Waypoint, WaypointResult
from app.seed.demo_data import create_demo_data
from app.services.demo_users import DEMO_PASSWORD

SCHEDULED, LIVE = StageState.SCHEDULED, StageState.LIVE
PROVISIONAL, OFFICIAL = StageState.PROVISIONAL, StageState.OFFICIAL


def rows(standings: dict, classification: str, *fields: str) -> list[tuple]:
    return [
        (row["entry"]["rider_name"], *(row[field] for field in fields))
        for row in standings[classification]
    ]


@pytest.mark.parametrize(
    "path", ["/editions", "/editions/1", "/editions/1/classifications", "/stages/1"]
)
def test_ACC_1_guest_must_sign_in_to_see_races(client: TestClient, path: str) -> None:
    assert client.get(f"/api/v1{path}").status_code == 401


def test_list_has_every_published_race_by_status(fan: TestClient, session: Session) -> None:
    add_edition(session, "Draft", [SCHEDULED], is_published=False)
    add_edition(session, "Finished", [OFFICIAL])
    add_edition(session, "Active", [OFFICIAL, SCHEDULED])
    add_edition(session, "Upcoming", [SCHEDULED])

    editions = fan.get("/api/v1/editions").json()

    names = {status: [edition["name"] for edition in editions[status]] for status in editions}
    assert names == {"active": ["Active"], "upcoming": ["Upcoming"], "finished": ["Finished"]}
    assert editions["finished"][0]["next_stage"] is None


def test_list_starts_with_the_next_race_and_the_last_finished_one(
    fan: TestClient, session: Session
) -> None:
    for month in (4, 6, 5):
        add_edition(session, f"Finished in month {month}", [OFFICIAL], start=date(2026, month, 1))
        add_edition(session, f"Starts in month {month}", [SCHEDULED], start=date(2027, month, 1))

    editions = fan.get("/api/v1/editions").json()

    assert [edition["start_date"] for edition in editions["finished"]] == [
        "2026-06-01",
        "2026-05-01",
        "2026-04-01",
    ]
    assert [edition["start_date"] for edition in editions["upcoming"]] == [
        "2027-04-01",
        "2027-05-01",
        "2027-06-01",
    ]


def test_list_shows_who_leads_or_won_every_race(
    fan: TestClient, session: Session, tour: Edition
) -> None:
    classic = add_edition(session, "Classic", [OFFICIAL])
    add_entries(session, classic, "D", "E")
    add_results(session, classic, 1, ("E", FOUR_HOURS), ("D", FOUR_HOURS + 5))
    add_edition(session, "Upcoming", [SCHEDULED])

    editions = fan.get("/api/v1/editions").json()

    leaders = {
        edition["name"]: edition["leader"]
        and (edition["leader"]["entry"]["rider_name"], edition["leader"]["after_stage"])
        for status in editions
        for edition in editions[status]
    }
    # On the tour, B is 20 seconds ahead of A after stage 2, worked out below.
    assert leaders == {tour.race.name: ("B", 2), "Classic": ("E", 1), "Upcoming": None}


def test_STG_4_list_shows_the_leader_before_the_reopened_stage(
    fan: TestClient, session: Session, tour: Edition
) -> None:
    tour.stages[1].state = PROVISIONAL
    session.flush()
    leader = fan.get("/api/v1/editions").json()["active"][0]["leader"]
    assert (leader["entry"]["rider_name"], leader["after_stage"]) == ("A", 1)

    tour.stages[0].state = PROVISIONAL
    session.flush()
    assert fan.get("/api/v1/editions").json()["active"][0]["leader"] is None


def test_RACE_1_draft_does_not_exist_for_a_fan(fan: TestClient, session: Session) -> None:
    draft = add_edition(session, "Draft", [SCHEDULED, SCHEDULED], is_published=False)

    for path in (
        f"/editions/{draft.id}",
        f"/editions/{draft.id}/classifications",
        f"/stages/{draft.stages[0].id}",
    ):
        assert fan.get(f"/api/v1{path}").status_code == 404


def test_race_page_shows_winners_and_who_left(fan: TestClient, tour: Edition) -> None:
    page = fan.get(f"/api/v1/editions/{tour.id}").json()

    winners = [stage["winner"] and stage["winner"]["rider_name"] for stage in page["stages"]]
    assert winners == ["A", "B", None]
    start_list = [
        (row["entry"]["rider_name"], row["left_on_stage"], row["left_with_status"])
        for row in page["start_list"]
    ]
    assert start_list == [("A", None, None), ("B", None, None), ("C", 2, "DNF")]


def test_race_page_and_list_show_the_sprints_and_climbs_of_every_stage(
    fan: TestClient, session: Session, tour: Edition
) -> None:
    first, _, third = tour.stages
    session.add_all(
        [
            Waypoint(stage_id=first.id, kind=WaypointKind.CLIMB, category=2, kilometre=80),
            Waypoint(stage_id=first.id, kind=WaypointKind.SPRINT, kilometre=30.5),
            Waypoint(stage_id=third.id, kind=WaypointKind.CLIMB, category=1, kilometre=120),
        ]
    )
    session.flush()

    race_page = fan.get(f"/api/v1/editions/{tour.id}").json()
    [listed_race] = fan.get("/api/v1/editions").json()["active"]

    for race in (race_page, listed_race):
        waypoints = [
            [(row["kind"], row["category"], row["kilometre"]) for row in stage["waypoints"]]
            for stage in race["stages"]
        ]
        assert waypoints == [
            [("sprint", None, 30.5), ("climb", 2, 80.0)],
            [],
            [("climb", 1, 120.0)],
        ]


def test_CLS_1_standings_after_the_first_stage(fan: TestClient, tour: Edition) -> None:
    standings = fan.get(f"/api/v1/editions/{tour.id}/classifications?after_stage=1").json()

    assert standings["after_stage"] == 1
    # Worked out by hand in section 6 of the rules: 3:59:50, 3:59:54 and 4:00:01.
    assert rows(standings, "general", "position", "time_seconds", "gap_seconds") == [
        ("A", 1, FOUR_HOURS - 10, 0),
        ("B", 2, FOUR_HOURS - 6, 4),
        ("C", 3, FOUR_HOURS + 1, 11),
    ]
    assert rows(standings, "points", "points") == [("A", 20), ("B", 17), ("C", 15)]
    assert standings["mountains"] == []
    assert standings["youth"] == []
    assert standings["team"] == [
        {
            "position": 1,
            "team_id": tour.entries[0].team_id,
            "team_name": "Test Team",
            "time_seconds": 3 * FOUR_HOURS + 5,
            "gap_seconds": 0,
        }
    ]


def test_standings_count_all_official_stages_by_default(fan: TestClient, tour: Edition) -> None:
    standings = fan.get(f"/api/v1/editions/{tour.id}/classifications").json()

    assert standings["after_stage"] == 2
    # A: 4:00:00 + 4:00:20 - 10 - 6. B: 4:00:00 + 4:00:00 - 6 - 10. C left on stage 2.
    assert rows(standings, "general", "time_seconds", "gap_seconds") == [
        ("B", 2 * FOUR_HOURS - 16, 0),
        ("A", 2 * FOUR_HOURS + 4, 20),
    ]


@pytest.mark.parametrize(
    ("states", "expected"),
    [
        ([SCHEDULED, SCHEDULED], 0),
        ([OFFICIAL, OFFICIAL, SCHEDULED], 2),
        ([OFFICIAL, OFFICIAL, PROVISIONAL, OFFICIAL], 2),
        ([PROVISIONAL, OFFICIAL], 0),
        ([OFFICIAL, LIVE], 1),
    ],
)
def test_STG_4_public_stages_have_no_break(states: list[StageState], expected: int) -> None:
    assert count_public_stages(states) == expected


def test_STG_4_reopened_stage_leaves_the_public_standings(
    fan: TestClient, session: Session, tour: Edition
) -> None:
    tour.stages[1].state = PROVISIONAL
    session.flush()

    assert fan.get(f"/api/v1/editions/{tour.id}/classifications").json()["after_stage"] == 1
    page = fan.get(f"/api/v1/editions/{tour.id}").json()
    assert page["stages"][1]["winner"] is None
    assert all(row["left_on_stage"] is None for row in page["start_list"])
    assert fan.get(f"/api/v1/stages/{tour.stages[1].id}").json()["results"] == []


def test_standings_after_a_stage_without_official_result_do_not_exist(
    fan: TestClient, tour: Edition
) -> None:
    path = f"/api/v1/editions/{tour.id}/classifications"

    assert fan.get(f"{path}?after_stage=3").status_code == 404
    assert fan.get(f"{path}?after_stage=0").status_code == 422


def test_standings_are_empty_before_the_first_result(fan: TestClient, session: Session) -> None:
    edition = add_edition(session, "Upcoming", [SCHEDULED, SCHEDULED])
    add_entries(session, edition, "A")

    standings = fan.get(f"/api/v1/editions/{edition.id}/classifications").json()

    assert standings == {
        "after_stage": 0,
        "general": [],
        "points": [],
        "mountains": [],
        "youth": [],
        "team": [],
    }


def test_CLS_4_one_day_race_has_no_classifications(fan: TestClient, session: Session) -> None:
    race = add_edition(session, "One Day", [OFFICIAL])

    assert fan.get(f"/api/v1/editions/{race.id}/classifications").status_code == 404


def test_RES_3_stage_result_has_gaps_and_riders_who_left_at_the_end(
    fan: TestClient, tour: Edition
) -> None:
    stage = fan.get(f"/api/v1/stages/{tour.stages[1].id}").json()

    assert stage["edition_name"] == "Test Tour"
    results = [
        (row["entry"]["rider_name"], row["status"], row["position"], row["gap_seconds"])
        for row in stage["results"]
    ]
    assert results == [("B", "FINISHED", 1, 0), ("A", "FINISHED", 2, 20), ("C", "DNF", None, None)]


def test_stage_shows_the_places_that_earn_points(
    fan: TestClient, session: Session, tour: Edition
) -> None:
    climb = Waypoint(
        stage_id=tour.stages[0].id, kind=WaypointKind.CLIMB, category=3, kilometre=80.0
    )
    session.add(climb)
    session.flush()
    for position, name in enumerate("CBA", start=1):
        session.add(
            WaypointResult(waypoint_id=climb.id, entry_id=entry_id(tour, name), position=position)
        )
    session.flush()

    [waypoint] = fan.get(f"/api/v1/stages/{tour.stages[0].id}").json()["waypoints"]

    # A category 3 climb gives 2 points and 1 point.
    places = [(place["entry"]["rider_name"], place["points"]) for place in waypoint["places"]]
    assert places == [("C", 2), ("B", 1)]


def test_demo_tour_shows_who_leads_and_by_how_much(client: TestClient, session: Session) -> None:
    create_demo_data(session, datetime(2026, 6, 16, tzinfo=UTC))
    credentials = {"username": "sam.ellery", "password": DEMO_PASSWORD}
    assert client.post("/api/v1/session", json=credentials).status_code == 204
    [tour] = client.get("/api/v1/editions").json()["active"]

    standings = client.get(f"/api/v1/editions/{tour['id']}/classifications").json()

    assert standings["after_stage"] == 4
    leaders = rows(standings, "general", "gap_seconds")[:2]
    assert leaders == [("Luca Montefalco", 0), ("Henrik Solvang", 7)]
    assert len(standings["general"]) == 60
    assert len(standings["team"]) == 8
