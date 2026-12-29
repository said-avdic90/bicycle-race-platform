from typing import Any

import pytest
from conftest import CurrentTime, sign_in
from factories import FOUR_HOURS, add_edition, add_entries, add_results, entry_id
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.domain.types import Role, StageState, WaypointKind
from app.models import DecisionLog, Edition, Stage, Waypoint, WaypointResult

SCHEDULED, LIVE = StageState.SCHEDULED, StageState.LIVE
PROVISIONAL, OFFICIAL = StageState.PROVISIONAL, StageState.OFFICIAL


@pytest.fixture
def reviewed(session: Session, tour: Edition) -> Stage:
    """Stage 2 of the test tour, waiting for the commissaire."""
    stage = tour.stages[1]
    stage.state = PROVISIONAL
    session.flush()
    return stage


def confirm(browser: TestClient, stage: Stage, version: int | None = None) -> int:
    body = {"version": version or stage.version}
    return browser.post(f"/api/v1/stages/{stage.id}/confirm", json=body).status_code


def reopen(
    browser: TestClient, stage: Stage, reason: str = "Wrong photo finish", version: int = 0
) -> int:
    body = {"version": version or stage.version, "reason": reason}
    return browser.post(f"/api/v1/stages/{stage.id}/reopen", json=body).status_code


def decisions(browser: TestClient, stage: Stage) -> list[dict[str, Any]]:
    return browser.get(f"/api/v1/stages/{stage.id}/decisions").json()


def standings(browser: TestClient, edition: Edition) -> dict[str, Any]:
    return browser.get(f"/api/v1/editions/{edition.id}/classifications").json()


def role_browser(app: FastAPI, session: Session, tour: Edition, role: Role | None) -> TestClient:
    entry = tour.entries[0]
    links = {
        Role.RIDER: {"rider_id": entry.rider_id},
        Role.TEAM_STAFF: {"team_id": entry.team_id},
    }
    return sign_in(app, session, role, **links.get(role, {})) if role else TestClient(app)


@pytest.mark.parametrize("role", [None, *Role])
def test_ACC_1_only_a_commissaire_confirms_and_reopens(
    app: FastAPI, session: Session, tour: Edition, reviewed: Stage, role: Role | None
) -> None:
    browser = role_browser(app, session, tour, role)
    expected = {None: 401, Role.COMMISSAIRE: 204}.get(role, 403)

    assert confirm(browser, reviewed) == expected
    # Stage 1 is official for every role.
    assert reopen(browser, tour.stages[0]) == expected


@pytest.mark.parametrize("role", [None, *Role])
def test_ACC_1_only_media_and_commissaires_see_the_review(
    app: FastAPI, session: Session, tour: Edition, reviewed: Stage, role: Role | None
) -> None:
    browser = role_browser(app, session, tour, role)
    expected = {None: 401, Role.MEDIA: 200, Role.COMMISSAIRE: 200}.get(role, 403)

    for path in ("provisional", "decisions"):
        answer = browser.get(f"/api/v1/stages/{reviewed.id}/{path}")
        assert answer.status_code == expected, path


def test_provisional_result_has_every_rider_and_every_place(
    commissaire: TestClient, session: Session, tour: Edition, reviewed: Stage
) -> None:
    sprint = Waypoint(stage_id=reviewed.id, kind=WaypointKind.SPRINT, kilometre=40.0)
    session.add(sprint)
    session.flush()
    for position, name in enumerate(("C", "A"), start=1):
        session.add(
            WaypointResult(waypoint_id=sprint.id, entry_id=entry_id(tour, name), position=position)
        )
    session.flush()
    session.expire_all()

    result = commissaire.get(f"/api/v1/stages/{reviewed.id}/provisional").json()

    rows = [
        (row["entry"]["rider_name"], row["status"], row["position"], row["gap_seconds"])
        for row in result["results"]
    ]
    assert rows == [("B", "FINISHED", 1, 0), ("A", "FINISHED", 2, 20), ("C", "DNF", None, None)]
    assert result["results"][1]["time_seconds"] == FOUR_HOURS + 20
    [waypoint] = result["waypoints"]
    assert [(place["entry"]["rider_name"], place["points"]) for place in waypoint["places"]] == [
        ("C", 10),
        ("A", 6),
    ]


def test_only_a_provisional_stage_has_a_provisional_result(
    commissaire: TestClient, tour: Edition
) -> None:
    for stage in (tour.stages[0], tour.stages[2]):
        assert commissaire.get(f"/api/v1/stages/{stage.id}/provisional").status_code == 404


def test_STG_4_confirmed_stage_counts_and_a_reopened_one_does_not(
    commissaire: TestClient, fan: TestClient, tour: Edition, reviewed: Stage
) -> None:
    after_stage_1 = standings(fan, tour)
    assert after_stage_1["after_stage"] == 1

    assert confirm(commissaire, reviewed) == 204

    after_stage_2 = standings(fan, tour)
    assert after_stage_2["after_stage"] == 2
    # Worked out by hand: B has 4:00:00 twice minus 6 and 10 seconds of bonuses.
    leader = after_stage_2["general"][0]
    assert (leader["entry"]["rider_name"], leader["time_seconds"]) == ("B", 2 * FOUR_HOURS - 16)
    assert len(fan.get(f"/api/v1/stages/{reviewed.id}").json()["results"]) == 3

    assert reopen(commissaire, reviewed) == 204
    assert standings(fan, tour) == after_stage_1
    assert fan.get(f"/api/v1/stages/{reviewed.id}").json()["results"] == []


@pytest.mark.parametrize(
    ("state", "can_confirm", "can_reopen"),
    [
        (SCHEDULED, 409, 409),
        (LIVE, 409, 409),
        (PROVISIONAL, 204, 409),
        (OFFICIAL, 409, 204),
    ],
)
def test_STG_1_only_two_changes_are_decided_by_hand(
    commissaire: TestClient,
    session: Session,
    tour: Edition,
    state: StageState,
    can_confirm: int,
    can_reopen: int,
) -> None:
    stage = tour.stages[2]
    for decide, expected in ((confirm, can_confirm), (reopen, can_reopen)):
        stage.state = state
        session.flush()
        assert decide(commissaire, stage) == expected


@pytest.mark.parametrize(("other_state", "expected"), [(LIVE, 409), (PROVISIONAL, 204)])
def test_STG_3_stage_is_not_reopened_while_another_is_live(
    commissaire: TestClient,
    session: Session,
    tour: Edition,
    other_state: StageState,
    expected: int,
) -> None:
    tour.stages[2].state = other_state
    session.flush()

    assert reopen(commissaire, tour.stages[0]) == expected


def test_STG_3_live_stage_of_another_race_does_not_matter(
    commissaire: TestClient, session: Session, tour: Edition
) -> None:
    other = add_edition(session, "Other Tour", [LIVE, SCHEDULED])
    add_entries(session, other, "D")

    assert reopen(commissaire, tour.stages[0]) == 204
    assert other.stages[0].state is LIVE


@pytest.mark.parametrize("reason", ["", "   "])
def test_COR_3_reopening_needs_a_reason(
    commissaire: TestClient, session: Session, tour: Edition, reason: str
) -> None:
    assert reopen(commissaire, tour.stages[0], reason=reason) == 422
    assert tour.stages[0].state is OFFICIAL
    assert decisions(commissaire, tour.stages[0]) == []


def test_COR_5_log_says_who_when_what_and_why(
    commissaire: TestClient, time: CurrentTime, reviewed: Stage
) -> None:
    confirm(commissaire, reviewed)
    time.pass_seconds(90)
    reopen(commissaire, reviewed, reason="  Wrong photo finish ")

    reopening, confirmation = decisions(commissaire, reviewed)
    assert (
        confirmation.items()
        >= {
            "commissaire_name": "Test Account",
            "decided_at": "2026-06-12T12:00:00Z",
            "old_state": "provisional",
            "new_state": "official",
            "reason": None,
        }.items()
    )
    assert (
        reopening.items()
        >= {
            "decided_at": "2026-06-12T12:01:30Z",
            "old_state": "official",
            "new_state": "provisional",
            "reason": "Wrong photo finish",
        }.items()
    )


def test_ACC_4_another_commissaire_can_reopen(
    app: FastAPI, session: Session, commissaire: TestClient, reviewed: Stage
) -> None:
    confirm(commissaire, reviewed)

    assert reopen(sign_in(app, session, Role.COMMISSAIRE), reviewed) == 204

    reopening, confirmation = session.scalars(
        select(DecisionLog).order_by(DecisionLog.id.desc())
    ).all()
    assert reopening.commissaire_id != confirmation.commissaire_id


def test_decision_about_an_old_state_of_the_stage_is_refused(
    commissaire: TestClient, session: Session, reviewed: Stage
) -> None:
    seen_version = reviewed.version
    reviewed.clock_elapsed_seconds += 1
    session.flush()

    assert confirm(commissaire, reviewed, version=seen_version) == 409
    assert reviewed.state is PROVISIONAL
    assert session.scalar(select(func.count()).select_from(DecisionLog)) == 0

    assert confirm(commissaire, reviewed) == 204
    assert reopen(commissaire, reviewed, version=seen_version) == 409


def test_RACE_1_draft_has_no_results_to_decide_about(
    commissaire: TestClient, session: Session
) -> None:
    draft = add_edition(session, "Draft", [PROVISIONAL], is_published=False)

    assert confirm(commissaire, draft.stages[0]) == 404
    assert commissaire.get(f"/api/v1/stages/{draft.stages[0].id}/decisions").status_code == 404


def test_RACE_10_race_is_finished_when_its_last_stage_is_confirmed(
    commissaire: TestClient, fan: TestClient, session: Session, tour: Edition
) -> None:
    last = tour.stages[2]
    add_results(session, tour, 3, ("A", FOUR_HOURS), ("B", FOUR_HOURS))
    last.state = PROVISIONAL
    session.flush()
    assert fan.get(f"/api/v1/editions/{tour.id}").json()["status"] == "active"

    confirm(commissaire, last)

    assert fan.get(f"/api/v1/editions/{tour.id}").json()["status"] == "finished"
