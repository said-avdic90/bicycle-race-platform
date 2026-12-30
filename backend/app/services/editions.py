from collections.abc import Mapping, Sequence
from dataclasses import dataclass

from sqlalchemy import ColumnElement, ScalarSelect, select
from sqlalchemy.orm import Session, joinedload, selectinload
from sqlalchemy.orm.interfaces import ORMOption

from app.domain.edition_status import EditionStatus, find_edition_status
from app.domain.types import ResultStatus
from app.models import Edition, Entry, Stage
from app.services.errors import NotFoundError
from app.services.results import load_official_results

WITH_START_LIST = (
    joinedload(Edition.race),
    selectinload(Edition.stages),
    selectinload(Edition.entries).options(joinedload(Entry.rider), joinedload(Entry.team)),
)

# What the profile of a stage is sketched from (RACE-11).
WITH_WAYPOINTS = selectinload(Edition.stages).selectinload(Stage.waypoints)


@dataclass(frozen=True)
class Withdrawal:
    """When and how a rider left the race."""

    stage_number: int
    status: ResultStatus


@dataclass(frozen=True)
class EditionOverview:
    edition: Edition
    # Only official results count. By stage and by entry.
    winners: Mapping[int, Entry]
    withdrawals: Mapping[int, Withdrawal]


def find_published_editions(
    session: Session, *more_to_load: ORMOption
) -> dict[EditionStatus, list[Edition]]:
    """Published editions by status, the earliest first."""
    editions = session.scalars(
        select(Edition)
        .where(Edition.is_published)
        .options(joinedload(Edition.race), selectinload(Edition.stages), *more_to_load)
    ).all()

    by_status: dict[EditionStatus, list[Edition]] = {status: [] for status in EditionStatus}
    for edition in sorted(editions, key=lambda edition: edition.stages[0].date):
        by_status[edition_status(edition)].append(edition)
    return by_status


def edition_status(edition: Edition) -> EditionStatus:
    return find_edition_status([stage.state for stage in edition.stages])


def choose_current_edition(editions: Sequence[Edition]) -> Edition | None:
    """The race shown first: the active one, or else the last finished, or else the next (ACC-6).

    The editions come from the latest to the earliest.
    """
    by_status = {
        status: [edition for edition in editions if edition_status(edition) is status]
        for status in EditionStatus
    }
    in_order = [
        *by_status[EditionStatus.ACTIVE],
        *by_status[EditionStatus.FINISHED],
        *reversed(by_status[EditionStatus.UPCOMING]),
    ]
    return in_order[0] if in_order else None


def find_edition(session: Session, edition_id: int, *more_to_load: ORMOption) -> Edition:
    """One published edition with its start list."""
    edition = session.scalar(
        select(Edition)
        .where(Edition.id == edition_id, Edition.is_published)
        .options(*WITH_START_LIST, *more_to_load)
    )
    if edition is None:
        raise NotFoundError("This race does not exist.")
    return edition


def lock_edition(session: Session, edition_id: int | ScalarSelect[int]) -> None:
    """Changes in the same race wait for each other."""
    session.execute(select(Edition.id).where(Edition.id == edition_id).with_for_update())
    # What was read before the lock may be old by now.
    session.expire_all()


def find_stage(session: Session, stage_id: int) -> Stage:
    """One stage of a published race, with the start list."""
    stage = session.get(Stage, stage_id)
    if stage is None:
        raise NotFoundError("This stage does not exist.")
    find_edition(session, stage.edition_id)
    return stage


def find_editions_with(session: Session, entry_condition: ColumnElement[bool]) -> list[Edition]:
    """Published editions with such an entry in the start list, the latest first."""
    editions = session.scalars(
        select(Edition)
        .where(Edition.is_published, Edition.entries.any(entry_condition))
        .options(*WITH_START_LIST)
    )
    return sorted(editions, key=lambda edition: edition.stages[0].date, reverse=True)


def find_edition_overview(session: Session, edition_id: int) -> EditionOverview:
    edition = find_edition(session, edition_id, WITH_WAYPOINTS)
    entries = {entry.id: entry for entry in edition.entries}
    winners: dict[int, Entry] = {}
    withdrawals: dict[int, Withdrawal] = {}
    for stage, data in load_official_results(session, edition):
        for result in data.results:
            if result.position == 1:
                winners[stage.id] = entries[result.entry_id]
            if result.status is not ResultStatus.FINISHED:
                withdrawals[result.entry_id] = Withdrawal(stage.number, result.status)
    return EditionOverview(edition, winners, withdrawals)
