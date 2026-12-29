"""The stage lifecycle: how a stage starts, runs and ends."""

from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from app.domain.simulator import last_finish_seconds
from app.domain.stage_clock import START_SPEED, StageClock
from app.domain.types import ClockSpeed, StageState
from app.models import Edition, Stage
from app.services.editions import find_stage
from app.services.errors import ConflictError
from app.services.simulation import find_abandons, find_starters, finish_stage, write_stage_script


def start_stage(session: Session, stage_id: int, now: datetime) -> None:
    stage = lock_stage(session, stage_id)
    problem = find_start_problem(session, stage)
    if problem:
        raise ConflictError(problem)
    set_clock(stage, StageClock(speed=START_SPEED).start(now))
    stage.state = StageState.LIVE
    session.commit()


def find_start_problem(session: Session, stage: Stage) -> str | None:
    """Why the stage cannot start now, or nothing if it can (STG-1, STG-2)."""
    earlier_stages = [other for other in stage.edition.stages if other.number < stage.number]
    if stage.state is not StageState.SCHEDULED:
        return "This stage has already started."
    if any(earlier.state is not StageState.OFFICIAL for earlier in earlier_stages):
        return "Every earlier stage must have an official result first."
    if not find_starters(session, stage):
        return "There are no riders to start."
    return None


def change_clock(
    session: Session,
    stage_id: int,
    *,
    version: int,
    is_running: bool,
    speed: ClockSpeed,
    now: datetime,
) -> None:
    """Pause, continue or change the speed (LIVE-10). The version is the one the user saw."""
    stage = lock_stage(session, stage_id)
    if stage.state is not StageState.LIVE:
        raise ConflictError("This stage is not live.")
    check_version(stage, version)

    clock = stage_clock(stage).change_speed(speed, now)
    set_clock(stage, clock.start(now) if is_running else clock.pause(now))
    session.commit()


def finish_ended_stages(session: Session, now: datetime) -> None:
    """Make every stage whose last rider has finished provisional, exactly once."""
    live_stages = session.scalars(select(Stage).where(Stage.state == StageState.LIVE)).all()
    for live_stage in live_stages:
        if has_ended(session, live_stage, now):
            stage = lock_stage(session, live_stage.id)
            # Another request may have done it while this one waited for the lock.
            if stage.state is StageState.LIVE:
                finish_stage(session, stage)
                stage.state = StageState.PROVISIONAL
            session.commit()


def has_ended(session: Session, stage: Stage, now: datetime) -> bool:
    script = write_stage_script(session, stage)
    last_finish = last_finish_seconds(script, find_abandons(session, stage))
    return stage_clock(stage).race_seconds(now) >= last_finish


def lock_stage(session: Session, stage_id: int) -> Stage:
    """Load a stage for a change. Changes in the same race wait for each other."""
    edition_id = select(Stage.edition_id).where(Stage.id == stage_id).scalar_subquery()
    session.execute(select(Edition.id).where(Edition.id == edition_id).with_for_update())
    # What was read before the lock may be old by now.
    session.expire_all()
    return find_stage(session, stage_id)


def check_version(stage: Stage, version: int) -> None:
    """Refuse a change that is based on an old state of the stage."""
    if stage.version != version:
        raise ConflictError("Someone else has just changed this stage. Check it and try again.")


def mark_changed(stage: Stage) -> None:
    """Give the stage a new version when something outside its own row has changed."""
    flag_modified(stage, "state")


def stage_clock(stage: Stage) -> StageClock:
    return StageClock(stage.clock_elapsed_seconds, stage.clock_started_at, stage.clock_speed)


def set_clock(stage: Stage, clock: StageClock) -> None:
    stage.clock_elapsed_seconds = clock.elapsed_seconds
    stage.clock_started_at = clock.started_at
    stage.clock_speed = clock.speed
