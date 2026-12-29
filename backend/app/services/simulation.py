"""Connects the simulator to the database."""

from collections.abc import Mapping, Sequence

from sqlalchemy import ColumnElement, func, select
from sqlalchemy.orm import Session

from app.domain.rider_abilities import Starter
from app.domain.simulator import StageSnapshot, final_snapshot, last_finish_seconds
from app.domain.stage_script import PlannedWaypoint, StagePlan, StageScript, write_script
from app.domain.types import LiveEventKind, ResultStatus, StageState
from app.models import (
    Entry,
    LiveEvent,
    LiveEventEntry,
    Rider,
    Stage,
    StageResult,
    Waypoint,
    WaypointResult,
)


def write_stage_script(session: Session, stage: Stage) -> StageScript:
    """The same stage with the same riders always gives the same script (LIVE-12)."""
    waypoints = session.scalars(
        select(Waypoint).where(Waypoint.stage_id == stage.id).order_by(Waypoint.kilometre)
    )
    plan = StagePlan(
        seed=stage.id,
        type=stage.type,
        distance_km=stage.distance_km,
        waypoints=tuple(
            PlannedWaypoint(waypoint.id, waypoint.kind, waypoint.category, waypoint.kilometre)
            for waypoint in waypoints
        ),
    )
    return write_script(plan, find_starters(session, stage))


def find_starters(session: Session, stage: Stage) -> Sequence[Starter]:
    """Everyone on the start list who finished all earlier stages (RES-8)."""
    rows = session.execute(
        select(Entry.id, Rider.id, Rider.type)
        .join(Rider, Rider.id == Entry.rider_id)
        .where(Entry.edition_id == stage.edition_id, took_part(stage))
        .order_by(Entry.id)
    )
    return [Starter(entry_id, rider_id, rider_type) for entry_id, rider_id, rider_type in rows]


def took_part(stage: Stage) -> ColumnElement[bool]:
    if stage.state in (StageState.PROVISIONAL, StageState.OFFICIAL):
        # A stage that is over stays as it was ridden, even if an earlier one is corrected.
        return Entry.id.in_(select(StageResult.entry_id).where(StageResult.stage_id == stage.id))
    finished_stages = (
        select(func.count())
        .select_from(StageResult)
        .join(Stage, Stage.id == StageResult.stage_id)
        .where(
            StageResult.entry_id == Entry.id,
            StageResult.status == ResultStatus.FINISHED,
            Stage.number < stage.number,
        )
    )
    return finished_stages.scalar_subquery() == stage.number - 1


def find_abandons(
    session: Session, stage: Stage, except_event_id: int | None = None
) -> dict[int, float]:
    """The kilometre at which each entry left the race on this stage (LIVE-6)."""
    query = (
        select(LiveEventEntry.entry_id, LiveEvent.kilometre)
        .join(LiveEvent, LiveEvent.id == LiveEventEntry.live_event_id)
        .where(LiveEvent.stage_id == stage.id, LiveEvent.kind == LiveEventKind.ABANDON)
    )
    if except_event_id is not None:
        query = query.where(LiveEvent.id != except_event_id)
    return {entry_id: kilometre for entry_id, kilometre in session.execute(query)}


def finish_stage(session: Session, stage: Stage) -> None:
    """Save the results of a stage that is over and stop its clock."""
    script = write_stage_script(session, stage)
    abandons = find_abandons(session, stage)
    save_results(session, stage, final_snapshot(script, abandons), abandons)
    stage.clock_elapsed_seconds = last_finish_seconds(script, abandons)
    stage.clock_started_at = None


def save_results(
    session: Session, stage: Stage, snapshot: StageSnapshot, abandons: Mapping[int, float]
) -> None:
    for result in snapshot.results:
        session.add(
            StageResult(
                stage_id=stage.id,
                entry_id=result.entry_id,
                status=result.status,
                position=result.position,
                time_seconds=result.time_seconds,
            )
        )
    for entry_id in abandons:
        session.add(StageResult(stage_id=stage.id, entry_id=entry_id, status=ResultStatus.DNF))
    for waypoint_id, order in snapshot.waypoint_orders.items():
        for position, entry_id in enumerate(order, start=1):
            session.add(
                WaypointResult(waypoint_id=waypoint_id, entry_id=entry_id, position=position)
            )
