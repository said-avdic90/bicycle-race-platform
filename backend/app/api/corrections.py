from http import HTTPStatus

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.api.decisions import ReasonedDecision
from app.api.dependencies import (
    CurrentTime,
    DatabaseSession,
    SignedInAccount,
    finish_stages,
    require,
)
from app.api.schemas import EntrySummary, summarise_entries
from app.domain.limits import MAX_STAGE_SECONDS
from app.domain.permissions import Permission
from app.domain.stage_results import StageResultData
from app.domain.types import ResultStatus
from app.services.corrections import correct_stage_result, correct_waypoint
from app.services.preview import find_preview

router = APIRouter(dependencies=[Depends(finish_stages)])
can_correct = Depends(require(Permission.CORRECT_RESULTS))


class ResultCorrection(ReasonedDecision):
    status: ResultStatus
    # Only for a rider who finished. Without a position, the rider is placed by time.
    time_seconds: int | None = Field(gt=0, lt=MAX_STAGE_SECONDS)
    position: int | None = Field(ge=1)


class WaypointCorrection(ReasonedDecision):
    # Empty to take the rider out of the order.
    position: int | None = Field(ge=1)


class PreviewRow(BaseModel):
    position: int
    entry: EntrySummary
    gap_seconds: int
    # Empty for a rider who is not in the public classification now.
    old_position: int | None


class LeavingRider(BaseModel):
    entry: EntrySummary
    old_position: int


class PreviewDetails(BaseModel):
    # How many stages the public standings count now, and after the confirmation.
    stages_before: int
    stages_after: int
    general: list[PreviewRow]
    # Riders who will no longer be in the general classification.
    leaving: list[LeavingRider]


@router.patch(
    "/stages/{stage_id}/results/{entry_id}",
    dependencies=[can_correct],
    status_code=HTTPStatus.NO_CONTENT,
)
def patch_result(
    stage_id: int,
    entry_id: int,
    correction: ResultCorrection,
    session: DatabaseSession,
    account: SignedInAccount,
    now: CurrentTime,
) -> None:
    corrected = StageResultData(
        entry_id, correction.status, correction.position, correction.time_seconds
    )
    correct_stage_result(session, stage_id, corrected, correction.by(account.id, now))


@router.patch(
    "/waypoints/{waypoint_id}/results/{entry_id}",
    dependencies=[can_correct],
    status_code=HTTPStatus.NO_CONTENT,
)
def patch_waypoint_result(
    waypoint_id: int,
    entry_id: int,
    correction: WaypointCorrection,
    session: DatabaseSession,
    account: SignedInAccount,
    now: CurrentTime,
) -> None:
    decision = correction.by(account.id, now)
    correct_waypoint(session, waypoint_id, entry_id, correction.position, decision)


@router.get(
    "/stages/{stage_id}/preview",
    dependencies=[Depends(require(Permission.SEE_EFFECT_OF_CORRECTIONS))],
)
def get_preview(stage_id: int, session: DatabaseSession) -> PreviewDetails:
    preview = find_preview(session, stage_id)
    entries = summarise_entries(preview.edition)
    old_positions = {row.entry_id: row.position for row in preview.general_before}
    remaining = {row.entry_id for row in preview.general_after}
    return PreviewDetails(
        stages_before=preview.stages_before,
        stages_after=preview.stages_after,
        general=[
            PreviewRow(
                position=row.position,
                entry=entries[row.entry_id],
                gap_seconds=row.gap_seconds,
                old_position=old_positions.get(row.entry_id),
            )
            for row in preview.general_after
        ],
        leaving=[
            LeavingRider(entry=entries[entry_id], old_position=position)
            for entry_id, position in old_positions.items()
            if entry_id not in remaining
        ],
    )
