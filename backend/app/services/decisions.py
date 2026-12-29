"""What a commissaire decides about a whole result, and the log that keeps every decision."""

from collections.abc import Collection, Sequence
from dataclasses import dataclass
from datetime import datetime
from typing import TypedDict

from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.domain.classifications import StageData
from app.domain.types import ResultStatus, StageState
from app.models import DecisionLog, Stage, StageResult
from app.services.editions import find_stage
from app.services.errors import ConflictError, InvalidRequestError, NotFoundError
from app.services.results import find_absent_riders, load_results
from app.services.stage_control import check_version, lock_stage, mark_changed


@dataclass(frozen=True)
class Decision:
    """Who decides, when and why, and the version of the stage they saw."""

    commissaire_id: int
    decided_at: datetime
    version: int
    # Only a confirmation has none (COR-3).
    reason: str | None = None


class LoggedValue(TypedDict, total=False):
    """What a decision changed. Only the fields it was about are filled in."""

    state: StageState
    status: ResultStatus
    position: int | None
    time_seconds: int | None


@dataclass(frozen=True)
class ProvisionalResult:
    stage: Stage
    results: StageData
    # Riders who did not ride the stage, so they have nothing to correct (RES-9).
    absent_riders: Collection[int]


@dataclass(frozen=True)
class DecisionHistory:
    stage: Stage
    # The latest first.
    decisions: Sequence[DecisionLog]


def find_provisional_result(session: Session, stage_id: int) -> ProvisionalResult:
    stage = find_stage(session, stage_id)
    if stage.state is not StageState.PROVISIONAL:
        raise NotFoundError("This stage has no provisional result.")
    results = load_results(session, stage.edition)[stage.id]
    return ProvisionalResult(stage, results, find_absent_riders(stage, results))


def find_decisions(session: Session, stage_id: int) -> DecisionHistory:
    stage = find_stage(session, stage_id)
    decisions = session.scalars(
        select(DecisionLog)
        .where(DecisionLog.stage_id == stage.id)
        .order_by(DecisionLog.id.desc())
        .options(joinedload(DecisionLog.commissaire))
    ).all()
    return DecisionHistory(stage, decisions)


def confirm_stage(session: Session, stage_id: int, decision: Decision) -> None:
    """Make the result official."""
    stage = lock_stage(session, stage_id)
    if stage.state is not StageState.PROVISIONAL:
        raise ConflictError("Only a provisional result can be confirmed.")
    check_version(stage, decision.version)

    change_state(session, stage, StageState.OFFICIAL, decision)
    session.commit()


def reopen_stage(session: Session, stage_id: int, decision: Decision) -> None:
    """Make an official result provisional again (STG-3, COR-3)."""
    if not decision.reason:
        raise InvalidRequestError("Give a reason for reopening the stage.")
    stage = lock_stage(session, stage_id)
    if stage.state is not StageState.OFFICIAL:
        raise ConflictError("Only an official result can be reopened.")
    if any(other.state is StageState.LIVE for other in stage.edition.stages):
        raise ConflictError("Another stage of this race is live. Wait until it has ended.")
    check_version(stage, decision.version)

    session.execute(
        update(StageResult)
        .where(StageResult.stage_id == stage.id)
        .values(was_out=StageResult.status != ResultStatus.FINISHED)
    )
    change_state(session, stage, StageState.PROVISIONAL, decision)
    session.commit()


def change_state(session: Session, stage: Stage, state: StageState, decision: Decision) -> None:
    log_decision(session, stage, decision, old={"state": stage.state}, new={"state": state})
    stage.state = state
    for other in stage.edition.stages:
        if other is not stage and other.state is StageState.PROVISIONAL:
            # Its result can now be different (RES-8), and nobody may confirm one they have not
            # seen.
            mark_changed(other)


def log_decision(
    session: Session,
    stage: Stage,
    decision: Decision,
    *,
    old: LoggedValue,
    new: LoggedValue,
    entry_id: int | None = None,
    waypoint_id: int | None = None,
) -> None:
    """The log and the change itself are saved together."""
    session.add(
        DecisionLog(
            stage_id=stage.id,
            entry_id=entry_id,
            waypoint_id=waypoint_id,
            commissaire_id=decision.commissaire_id,
            decided_at=decision.decided_at,
            old_value=old,
            new_value=new,
            reason=decision.reason,
        )
    )
