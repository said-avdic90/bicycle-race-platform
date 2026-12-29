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
    EntrySummary,
    ResultRow,
    WaypointDetails,
    WaypointSummary,
    result_rows,
    summarise_entries,
    waypoint_details,
)
from app.domain.limits import MAX_REASON_LENGTH
from app.domain.permissions import Permission
from app.domain.types import ResultStatus, StageState
from app.services.decisions import (
    Decision,
    confirm_stage,
    find_decisions,
    find_provisional_result,
    reopen_stage,
)

router = APIRouter(dependencies=[Depends(finish_stages)])
can_decide = Depends(require(Permission.CONFIRM_AND_REOPEN_STAGES))


class ProvisionalResultDetails(BaseModel):
    results: list[ResultRow]
    waypoints: list[WaypointDetails]
    # Riders in the results who did not ride the stage. There is nothing to correct for them.
    absent_entry_ids: list[int]


class DecisionValue(BaseModel):
    """Only the fields that the decision was about are filled in."""

    state: StageState | None = None
    status: ResultStatus | None = None
    position: int | None = None
    time_seconds: int | None = None


class DecisionDetails(BaseModel):
    id: int
    decided_at: datetime
    commissaire_name: str
    # The corrected rider. Empty for a confirmation or a reopening.
    entry: EntrySummary | None
    # Where the rider got a new place, if the correction was about a sprint or climb.
    waypoint: WaypointSummary | None
    old_value: DecisionValue
    new_value: DecisionValue
    # Empty for a confirmation.
    reason: str | None


class Confirmation(BaseModel):
    # The version of the stage the user saw. A newer one means someone else has changed it.
    version: int


class ReasonedDecision(Confirmation):
    reason: str = Field(max_length=MAX_REASON_LENGTH)

    def by(self, commissaire_id: int, now: datetime) -> Decision:
        return Decision(commissaire_id, now, self.version, self.reason.strip())


@router.get(
    "/stages/{stage_id}/provisional",
    dependencies=[Depends(require(Permission.SEE_PROVISIONAL_RESULT))],
)
def get_provisional_result(stage_id: int, session: DatabaseSession) -> ProvisionalResultDetails:
    provisional = find_provisional_result(session, stage_id)
    entries = summarise_entries(provisional.stage.edition)
    return ProvisionalResultDetails(
        results=result_rows(provisional.results.results, entries),
        waypoints=waypoint_details(provisional.stage, provisional.results, entries),
        absent_entry_ids=sorted(provisional.absent_riders),
    )


@router.get(
    "/stages/{stage_id}/decisions", dependencies=[Depends(require(Permission.SEE_DECISION_LOG))]
)
def get_decisions(stage_id: int, session: DatabaseSession) -> list[DecisionDetails]:
    history = find_decisions(session, stage_id)
    entries = summarise_entries(history.stage.edition)
    waypoints = {
        waypoint.id: WaypointSummary.model_validate(waypoint)
        for waypoint in history.stage.waypoints
    }
    return [
        DecisionDetails(
            id=decision.id,
            decided_at=decision.decided_at,
            commissaire_name=decision.commissaire.name,
            entry=entries[decision.entry_id] if decision.entry_id else None,
            waypoint=waypoints[decision.waypoint_id] if decision.waypoint_id else None,
            old_value=DecisionValue(**decision.old_value),
            new_value=DecisionValue(**decision.new_value),
            reason=decision.reason,
        )
        for decision in history.decisions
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
    confirm_stage(session, stage_id, Decision(account.id, now, confirmation.version))


@router.post(
    "/stages/{stage_id}/reopen", dependencies=[can_decide], status_code=HTTPStatus.NO_CONTENT
)
def post_reopening(
    stage_id: int,
    reopening: ReasonedDecision,
    session: DatabaseSession,
    account: SignedInAccount,
    now: CurrentTime,
) -> None:
    reopen_stage(session, stage_id, reopening.by(account.id, now))
