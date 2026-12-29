"""What the commissaire records during a stage: attacks, crashes, abandons and notes."""

from collections.abc import Collection, Mapping
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.live_race import kilometres_reached
from app.domain.simulator import last_finish_seconds, take_snapshot
from app.domain.types import LiveEventKind, StageState
from app.models import LiveEvent, LiveEventEntry, Stage
from app.services.errors import ConflictError, InvalidRequestError, NotFoundError
from app.services.simulation import find_abandons, find_starters, write_stage_script
from app.services.stage_control import lock_stage, stage_clock

FINISHED_RIDER_ABANDONS = "A rider who has finished cannot abandon."
KINDS_WITH_RIDERS = {LiveEventKind.ATTACK, LiveEventKind.ABANDON}


@dataclass(frozen=True)
class EventData:
    kind: LiveEventKind
    entry_ids: Collection[int]
    # Without a kilometre, the event happened where its riders are now.
    kilometre: float | None
    note: str | None


def add_event(session: Session, stage_id: int, data: EventData, now: datetime) -> None:
    stage = lock_stage(session, stage_id)
    if stage.state is not StageState.LIVE:
        raise ConflictError("Events can be added only while the stage is live.")

    event = LiveEvent(stage_id=stage.id, version=1)
    write_event(session, stage, event, data, now)
    session.add(event)
    session.commit()


def change_event(
    session: Session, event_id: int, *, version: int, data: EventData, now: datetime
) -> None:
    stage, event = lock_event(session, event_id, version)
    write_event(session, stage, event, data, now)
    event.version += 1
    session.commit()


def delete_event(session: Session, event_id: int, *, version: int) -> None:
    _, event = lock_event(session, event_id, version)
    session.delete(event)
    session.commit()


def lock_event(session: Session, event_id: int, version: int) -> tuple[Stage, LiveEvent]:
    """Load an event for a change, which is possible until the stage is official (LIVE-5).

    The version is the one the user saw.
    """
    not_found = NotFoundError("This event does not exist.")
    stage_id = session.scalar(select(LiveEvent.stage_id).where(LiveEvent.id == event_id))
    if stage_id is None:
        raise not_found
    stage = lock_stage(session, stage_id)
    # Someone may have deleted it while this request waited for the lock.
    event = session.scalar(select(LiveEvent).where(LiveEvent.id == event_id))
    if event is None:
        raise not_found
    if stage.state is StageState.OFFICIAL:
        raise ConflictError("The result is official, so its events cannot change.")
    if event.version != version:
        raise ConflictError("Someone else has just changed this event. Check it and try again.")
    return stage, event


def write_event(
    session: Session, stage: Stage, event: LiveEvent, data: EventData, now: datetime
) -> None:
    check_content(session, stage, data)
    kilometre = find_kilometre(session, stage, event, data, now)
    event.kind = data.kind
    event.kilometre = kilometre
    event.note = data.note
    event.entries = [LiveEventEntry(entry_id=entry_id) for entry_id in sorted(set(data.entry_ids))]


def check_content(session: Session, stage: Stage, data: EventData) -> None:
    if data.kind in KINDS_WITH_RIDERS and not data.entry_ids:
        raise InvalidRequestError("Choose at least one rider.")
    if data.kind is LiveEventKind.NOTE and not data.note:
        raise InvalidRequestError("Write the text of the note.")
    starters = {starter.entry_id for starter in find_starters(session, stage)}
    if not starters.issuperset(data.entry_ids):
        raise InvalidRequestError("Choose only riders who started this stage.")


def find_kilometre(
    session: Session, stage: Stage, event: LiveEvent, data: EventData, now: datetime
) -> float:
    """Where the event happened, which must be somewhere its riders have been (LIVE-3)."""
    abandons = find_abandons(session, stage, except_event_id=event.id)
    if data.kind is LiveEventKind.ABANDON and not abandons.keys().isdisjoint(data.entry_ids):
        raise ConflictError("A rider can abandon only once.")

    script = write_stage_script(session, stage)
    is_live = stage.state is StageState.LIVE
    # The clock stops when the last rider finishes, but someone who left the race may have come
    # as far as their abandon only after that.
    race_seconds = (
        stage_clock(stage).race_seconds(now) if is_live else last_finish_seconds(script, {})
    )
    reached = kilometres_reached(take_snapshot(script, race_seconds, abandons).groups, abandons)
    if is_live and data.kind is LiveEventKind.ABANDON:
        check_still_riding(stage, event, data, reached)
    furthest = (
        min(reached[entry_id] for entry_id in data.entry_ids)
        if data.entry_ids
        else max(reached.values())
    )
    kilometre = furthest if data.kilometre is None else data.kilometre
    if kilometre > furthest:
        raise ConflictError(f"The riders have only reached kilometre {furthest:.1f}.")
    if data.kind is LiveEventKind.ABANDON and kilometre >= stage.distance_km:
        raise ConflictError(FINISHED_RIDER_ABANDONS)
    return kilometre


def check_still_riding(
    stage: Stage, event: LiveEvent, data: EventData, reached: Mapping[int, float]
) -> None:
    """Nobody can abandon after the finish, also not at an earlier kilometre (LIVE-6)."""
    # Without this event its riders would still be riding, so they may seem to have finished.
    already_out = (
        {entry.entry_id for entry in event.entries}
        if event.kind is LiveEventKind.ABANDON
        else set()
    )
    new_riders = set(data.entry_ids) - already_out
    if any(reached[entry_id] >= stage.distance_km for entry_id in new_riders):
        raise ConflictError(FINISHED_RIDER_ABANDONS)
