from datetime import date

import pytest
from factories import add_edition
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.domain.edition_status import EditionStatus, find_edition_status
from app.domain.types import StageState, WaypointKind
from app.models import Waypoint

SCHEDULED, LIVE = StageState.SCHEDULED, StageState.LIVE
PROVISIONAL, OFFICIAL = StageState.PROVISIONAL, StageState.OFFICIAL


@pytest.mark.parametrize(
    ("states", "expected"),
    [
        ([SCHEDULED, SCHEDULED], EditionStatus.UPCOMING),
        ([LIVE, SCHEDULED], EditionStatus.ACTIVE),
        ([OFFICIAL, SCHEDULED], EditionStatus.ACTIVE),
        ([OFFICIAL, PROVISIONAL], EditionStatus.ACTIVE),
        ([PROVISIONAL, OFFICIAL], EditionStatus.ACTIVE),
        ([OFFICIAL, OFFICIAL], EditionStatus.FINISHED),
        ([OFFICIAL], EditionStatus.FINISHED),
    ],
)
def test_RACE_10_status_follows_the_stages(
    states: list[StageState], expected: EditionStatus
) -> None:
    assert find_edition_status(states) is expected


def test_home_is_empty_without_races(client: TestClient) -> None:
    assert client.get("/api/v1/home").json() == {"active": [], "upcoming": []}


def test_guest_sees_the_active_race_with_its_next_stage(
    client: TestClient, session: Session
) -> None:
    edition = add_edition(session, "Test Tour", [OFFICIAL, OFFICIAL, SCHEDULED, SCHEDULED])

    assert client.get("/api/v1/home").json() == {
        "active": [
            {
                "id": edition.id,
                "race_id": edition.race_id,
                "name": "Test Tour",
                "year": 2026,
                "type": "multi_stage",
                "status": "active",
                "start_date": "2026-06-12",
                "end_date": "2026-06-15",
                "stage_count": 4,
                "next_stage": {
                    "id": edition.stages[2].id,
                    "number": 3,
                    "date": "2026-06-14",
                    "type": "hilly",
                    "distance_km": 150.5,
                    "state": "scheduled",
                },
                "waypoints": [],
                "progress": None,
                "top_ten": [],
            }
        ],
        "upcoming": [],
    }


def test_guest_sees_the_sprints_and_climbs_of_the_next_stage(
    client: TestClient, session: Session
) -> None:
    edition = add_edition(session, "Test Tour", [OFFICIAL, SCHEDULED, SCHEDULED])
    first, second, third = edition.stages
    climb = Waypoint(stage_id=second.id, kind=WaypointKind.CLIMB, category=1, kilometre=99.5)
    sprint = Waypoint(stage_id=second.id, kind=WaypointKind.SPRINT, kilometre=40)
    others = [
        Waypoint(stage_id=stage.id, kind=WaypointKind.SPRINT, kilometre=10)
        for stage in (first, third)
    ]
    session.add_all([climb, sprint, *others])
    session.flush()

    [active] = client.get("/api/v1/home").json()["active"]

    assert active["waypoints"] == [
        {"id": sprint.id, "kind": "sprint", "category": None, "kilometre": 40.0},
        {"id": climb.id, "kind": "climb", "category": 1, "kilometre": 99.5},
    ]


def test_RACE_1_drafts_and_finished_races_are_not_on_the_home_page(
    client: TestClient, session: Session
) -> None:
    add_edition(session, "Draft", [SCHEDULED], is_published=False)
    add_edition(session, "Finished", [OFFICIAL])

    assert client.get("/api/v1/home").json() == {"active": [], "upcoming": []}


def test_upcoming_races_start_with_the_earliest(client: TestClient, session: Session) -> None:
    add_edition(session, "Later", [SCHEDULED], start=date(2026, 8, 1))
    add_edition(session, "Sooner", [SCHEDULED], start=date(2026, 7, 1))

    upcoming = client.get("/api/v1/home").json()["upcoming"]

    assert [edition["name"] for edition in upcoming] == ["Sooner", "Later"]


def test_RACE_11_guest_sees_the_profiles_of_an_upcoming_race(
    client: TestClient, session: Session
) -> None:
    edition = add_edition(session, "Next Tour", [SCHEDULED, SCHEDULED])
    climb = Waypoint(
        stage_id=edition.stages[1].id, kind=WaypointKind.CLIMB, category=2, kilometre=99.5
    )
    session.add(climb)
    session.flush()

    [upcoming] = client.get("/api/v1/home").json()["upcoming"]

    assert [(stage["number"], stage["waypoints"]) for stage in upcoming["stages"]] == [
        (1, []),
        (2, [{"id": climb.id, "kind": "climb", "category": 2, "kilometre": 99.5}]),
    ]
