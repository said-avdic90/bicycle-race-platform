"""Connects the simulator to the database."""

from collections.abc import Mapping, Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.rider_abilities import Starter
from app.domain.simulator import StageSnapshot, last_finish_seconds, take_snapshot
from app.domain.stage_script import PlannedWaypoint, StagePlan, StageScript, write_script
from app.domain.types import ResultStatus
from app.models import Entry, Rider, Stage, StageResult, Waypoint, WaypointResult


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
    left_the_race = (
        select(StageResult.entry_id)
        .join(Stage, Stage.id == StageResult.stage_id)
        .where(
            Stage.edition_id == stage.edition_id,
            Stage.number < stage.number,
            StageResult.status != ResultStatus.FINISHED,
        )
    )
    rows = session.execute(
        select(Entry.id, Rider.id, Rider.type)
        .join(Rider, Rider.id == Entry.rider_id)
        .where(Entry.edition_id == stage.edition_id, Entry.id.not_in(left_the_race))
        .order_by(Entry.id)
    )
    return [Starter(entry_id, rider_id, rider_type) for entry_id, rider_id, rider_type in rows]


def finish_stage(session: Session, stage: Stage, abandons: Mapping[int, float]) -> None:
    """Save the results of a stage that is over and stop its clock."""
    script = write_stage_script(session, stage)
    last_finish = last_finish_seconds(script, abandons)
    save_results(session, stage, take_snapshot(script, last_finish, abandons), abandons)
    stage.clock_elapsed_seconds = last_finish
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
