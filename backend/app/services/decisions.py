"""What a commissaire decides about a result, and the log that keeps every decision."""

from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.domain.stage_results import gaps_to_winner
from app.domain.types import StageState
from app.models import DecisionLog, Stage
from app.services.editions import find_stage
from app.services.errors import ConflictError, InvalidRequestError, NotFoundError
from app.services.stage_control import check_version, lock_stage
from app.services.standings import result_data


@dataclass(frozen=True)
class ProvisionalResult:
    stage: Stage
    # Seconds behind the winner, by entry.
    gaps: Mapping[int, int]


def find_provisional_result(session: Session, stage_id: int) -> ProvisionalResult:
    stage = find_stage(session, stage_id)
    if stage.state is not StageState.PROVISIONAL:
        raise NotFoundError("This stage has no provisional result.")
    return ProvisionalResult(stage, gaps_to_winner(result_data(stage)))


def find_decisions(session: Session, stage_id: int) -> Sequence[DecisionLog]:
    """All decisions about a stage, the latest first."""
    stage = find_stage(session, stage_id)
    return session.scalars(
        select(DecisionLog)
        .where(DecisionLog.stage_id == stage.id)
        .order_by(DecisionLog.id.desc())
        .options(joinedload(DecisionLog.commissaire))
    ).all()


def confirm_stage(
    session: Session, stage_id: int, *, version: int, commissaire_id: int, now: datetime
) -> None:
    """Make the result official. The version is the one the commissaire saw."""
    stage = lock_stage(session, stage_id)
    if stage.state is not StageState.PROVISIONAL:
        raise ConflictError("Only a provisional result can be confirmed.")
    check_version(stage, version)

    change_state(session, stage, StageState.OFFICIAL, commissaire_id, now, reason=None)
    session.commit()


def reopen_stage(
    session: Session,
    stage_id: int,
    *,
    version: int,
    commissaire_id: int,
    reason: str,
    now: datetime,
) -> None:
    """Make an official result provisional again (STG-3, COR-3)."""
    if not reason:
        raise InvalidRequestError("Give a reason for reopening the stage.")
    stage = lock_stage(session, stage_id)
    if stage.state is not StageState.OFFICIAL:
        raise ConflictError("Only an official result can be reopened.")
    if any(other.state is StageState.LIVE for other in stage.edition.stages):
        raise ConflictError("Another stage of this race is live. Wait until it has ended.")
    check_version(stage, version)

    change_state(session, stage, StageState.PROVISIONAL, commissaire_id, now, reason)
    session.commit()


def change_state(
    session: Session,
    stage: Stage,
    state: StageState,
    commissaire_id: int,
    now: datetime,
    reason: str | None,
) -> None:
    """Change the state and log who did it. The log and the change are saved together."""
    session.add(
        DecisionLog(
            stage_id=stage.id,
            commissaire_id=commissaire_id,
            decided_at=now,
            old_value={"state": stage.state},
            new_value={"state": state},
            reason=reason,
        )
    )
    stage.state = state
