from datetime import datetime
from http import HTTPStatus

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.api.dependencies import (
    CurrentTime,
    DatabaseSession,
    SignedInAccount,
    finish_stages,
    require,
)
from app.api.schemas import (
    ResultRow,
    WaypointDetails,
    result_rows,
    summarise_entries,
    waypoint_details,
)
from app.domain.permissions import Permission
from app.domain.types import StageState
from app.services.decisions import (
    confirm_stage,
    find_decisions,
    find_provisional_result,
    reopen_stage,
)

MAX_REASON_LENGTH = 500

router = APIRouter(dependencies=[Depends(finish_stages)])
can_decide = Depends(require(Permission.CONFIRM_AND_REOPEN_STAGES))


class ProvisionalResultDetails(BaseModel):
    results: list[ResultRow]
    waypoints: list[WaypointDetails]


class DecisionDetails(BaseModel):
    id: int
    decided_at: datetime
    commissaire_name: str
    old_state: StageState
    new_state: StageState
    # Empty for a confirmation.
    reason: str | None


class Confirmation(BaseModel):
    # The version of the stage the user saw. A newer one means someone else has changed it.
    version: int


class Reopening(Confirmation):
    reason: str = Field(max_length=MAX_REASON_LENGTH)


@router.get(
    "/stages/{stage_id}/provisional",
    dependencies=[Depends(require(Permission.SEE_PROVISIONAL_RESULT))],
)
def get_provisional_result(stage_id: int, session: DatabaseSession) -> ProvisionalResultDetails:
    provisional = find_provisional_result(session, stage_id)
    entries = summarise_entries(provisional.stage.edition)
    return ProvisionalResultDetails(
        results=result_rows(provisional.stage, provisional.gaps, entries),
        waypoints=waypoint_details(provisional.stage, entries),
    )


@router.get(
    "/stages/{stage_id}/decisions", dependencies=[Depends(require(Permission.SEE_DECISION_LOG))]
)
def get_decisions(stage_id: int, session: DatabaseSession) -> list[DecisionDetails]:
    return [
        DecisionDetails(
            id=decision.id,
            decided_at=decision.decided_at,
            commissaire_name=decision.commissaire.name,
            old_state=decision.old_value["state"],
            new_state=decision.new_value["state"],
            reason=decision.reason,
        )
        for decision in find_decisions(session, stage_id)
    ]


@router.post(
    "/stages/{stage_id}/confirm", dependencies=[can_decide], status_code=HTTPStatus.NO_CONTENT
)
def post_confirmation(
    stage_id: int,
    confirmation: Confirmation,
    session: DatabaseSession,
    account: SignedInAccount,
    now: CurrentTime,
) -> None:
    confirm_stage(
        session, stage_id, version=confirmation.version, commissaire_id=account.id, now=now
    )


@router.post(
    "/stages/{stage_id}/reopen", dependencies=[can_decide], status_code=HTTPStatus.NO_CONTENT
)
def post_reopening(
    stage_id: int,
    reopening: Reopening,
    session: DatabaseSession,
    account: SignedInAccount,
    now: CurrentTime,
) -> None:
    reopen_stage(
        session,
        stage_id,
        version=reopening.version,
        commissaire_id=account.id,
        reason=reopening.reason.strip(),
        now=now,
    )
