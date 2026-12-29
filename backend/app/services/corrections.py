"""Corrections of a provisional result, one rider at a time."""

from collections.abc import Iterable, Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.classifications import StageData
from app.domain.corrections import correct_result, move_in_order, put_back, put_back_in_order
from app.domain.race_results import leave_out
from app.domain.stage_results import InvalidFinishOrderError, StageResultData
from app.domain.types import ResultStatus, StageState
from app.models import Stage, StageResult, Waypoint, WaypointResult
from app.services.decisions import Decision, LoggedValue, log_decision
from app.services.errors import ConflictError, InvalidRequestError, NotFoundError
from app.services.results import find_absent_riders, load_results, saved_results
from app.services.stage_control import check_version, lock_stage, mark_changed


def correct_stage_result(
    session: Session, stage_id: int, corrected: StageResultData, decision: Decision
) -> None:
    """Change the status, time and position of one rider (COR-1).

    Without a position, a rider who finished is placed by time.
    """
    check_content(corrected)
    stage = lock_for_correction(session, stage_id, decision)
    counted = load_correctable(session, stage).results
    old = find_result(counted, corrected.entry_id)
    try:
        results = correct_result(counted, corrected)
    except InvalidFinishOrderError as error:
        raise InvalidRequestError(str(error)) from error
    new = find_result(results, corrected.entry_id)
    if new == old:
        raise InvalidRequestError("This is already the result of the rider.")

    counted_ids = {result.entry_id for result in counted}
    left_out = [
        result for result in saved_results(stage).results if result.entry_id not in counted_ids
    ]
    save_stage_results(session, stage, put_back(results, left_out))
    log_decision(
        session,
        stage,
        decision,
        old=logged_result(old),
        new=logged_result(new),
        entry_id=corrected.entry_id,
    )
    mark_changed(stage)
    session.commit()


def correct_waypoint(
    session: Session, waypoint_id: int, entry_id: int, position: int | None, decision: Decision
) -> None:
    """Give a rider a new place at a sprint or climb, or take them out of its order (COR-1)."""
    stage_id = session.scalar(select(Waypoint.stage_id).where(Waypoint.id == waypoint_id))
    if stage_id is None:
        raise NotFoundError("This sprint or climb does not exist.")
    stage = lock_for_correction(session, stage_id, decision)
    counted = load_correctable(session, stage)
    find_result(counted.results, entry_id)

    counted_order = waypoint_order(stage, counted, waypoint_id)
    try:
        order = move_in_order(counted_order, entry_id, position)
    except InvalidFinishOrderError as error:
        raise InvalidRequestError(str(error)) from error
    if order == counted_order:
        raise InvalidRequestError("This is already the place of the rider.")

    saved_order = waypoint_order(stage, saved_results(stage), waypoint_id)
    left_out = set(saved_order) - set(counted_order)
    save_waypoint_order(session, waypoint_id, put_back_in_order(order, saved_order, left_out))
    log_decision(
        session,
        stage,
        decision,
        old={"position": place_in(counted_order, entry_id)},
        new={"position": position},
        entry_id=entry_id,
        waypoint_id=waypoint_id,
    )
    mark_changed(stage)
    session.commit()


def check_content(corrected: StageResultData) -> None:
    has_finished = corrected.status is ResultStatus.FINISHED
    if has_finished and corrected.time_seconds is None:
        raise InvalidRequestError("Enter the time of a rider who finished.")
    if not has_finished and (corrected.time_seconds, corrected.position) != (None, None):
        raise InvalidRequestError("Only a rider who finished has a time and a position.")


def lock_for_correction(session: Session, stage_id: int, decision: Decision) -> Stage:
    """Corrections need a reason and a provisional result (COR-2, COR-3)."""
    if not decision.reason:
        raise InvalidRequestError("Give a reason for the correction.")
    stage = lock_stage(session, stage_id)
    if stage.state is StageState.OFFICIAL:
        raise ConflictError("The result is official. Reopen the stage to correct it.")
    if stage.state is not StageState.PROVISIONAL:
        raise ConflictError("A result can be corrected only after the finish.")
    check_version(stage, decision.version)
    return stage


def load_correctable(session: Session, stage: Stage) -> StageData:
    """The result that counts, without riders who did not ride the stage (RES-9)."""
    counted = load_results(session, stage.edition)[stage.id]
    return leave_out(counted, find_absent_riders(stage, counted))


def find_result(results: Iterable[StageResultData], entry_id: int) -> StageResultData:
    for result in results:
        if result.entry_id == entry_id:
            return result
    raise NotFoundError("This rider has no result on this stage.")


def logged_result(result: StageResultData) -> LoggedValue:
    return {
        "status": result.status,
        "position": result.position,
        "time_seconds": result.time_seconds,
    }


def save_stage_results(session: Session, stage: Stage, results: Iterable[StageResultData]) -> None:
    rows = session.scalars(select(StageResult).where(StageResult.stage_id == stage.id))
    rows_by_entry = {row.entry_id: row for row in rows}
    for result in results:
        row = rows_by_entry[result.entry_id]
        row.status = result.status
        row.position = result.position
        row.time_seconds = result.time_seconds


def waypoint_order(stage: Stage, data: StageData, waypoint_id: int) -> list[int]:
    return next(
        list(waypoint_data.entry_ids)
        for waypoint, waypoint_data in zip(stage.waypoints, data.waypoints, strict=True)
        if waypoint.id == waypoint_id
    )


def place_in(order: Sequence[int], entry_id: int) -> int | None:
    return order.index(entry_id) + 1 if entry_id in order else None


def save_waypoint_order(session: Session, waypoint_id: int, order: Sequence[int]) -> None:
    rows = session.scalars(select(WaypointResult).where(WaypointResult.waypoint_id == waypoint_id))
    rows_by_entry = {row.entry_id: row for row in rows}
    for position, entry_id in enumerate(order, start=1):
        row = rows_by_entry.pop(entry_id, None)
        if row is None:
            row = WaypointResult(waypoint_id=waypoint_id, entry_id=entry_id)
            session.add(row)
        row.position = position
    for removed in rows_by_entry.values():
        session.delete(removed)
