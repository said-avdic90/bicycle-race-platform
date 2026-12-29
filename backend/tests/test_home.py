from datetime import date, timedelta

import pytest
from factories import make_account
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.domain.edition_status import EditionStatus, find_edition_status
from app.domain.types import RaceType, Role, StageState, StageType
from app.models import Edition, Race, Stage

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


def add_edition(
    session: Session,
    name: str,
    states: list[StageState],
    start: date = date(2026, 6, 12),
    is_published: bool = True,
) -> Edition:
    organiser = make_account(Role.ORGANISER)
    race = Race(name=name, type=RaceType.ONE_DAY if len(states) == 1 else RaceType.MULTI_STAGE)
    session.add_all([organiser, race])
    session.flush()
    edition = Edition(
        race_id=race.id, year=2026, organiser_id=organiser.id, is_published=is_published
    )
    session.add(edition)
    session.flush()
    # Added from the last to the first, because the order must come from the stage number.
    for number, state in reversed(list(enumerate(states, start=1))):
        session.add(
            Stage(
                edition_id=edition.id,
                number=number,
                date=start + timedelta(days=number - 1),
                type=StageType.HILLY,
                distance_km=150.5,
                state=state,
            )
        )
        session.flush()
    session.expire_all()
    return edition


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
                "name": "Test Tour",
                "year": 2026,
                "type": "multi_stage",
                "start_date": "2026-06-12",
                "end_date": "2026-06-15",
                "stage_count": 4,
                "next_stage": {
                    "number": 3,
                    "date": "2026-06-14",
                    "type": "hilly",
                    "distance_km": 150.5,
                    "state": "scheduled",
                },
            }
        ],
        "upcoming": [],
    }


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
