from collections.abc import Mapping
from dataclasses import dataclass

from sqlalchemy import ColumnElement, select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.domain.edition_status import EditionStatus, find_edition_status
from app.domain.types import ResultStatus, StageState
from app.models import Edition, Entry, Stage, StageResult
from app.services.errors import NotFoundError

WITH_START_LIST = (
    joinedload(Edition.race),
    selectinload(Edition.stages),
    selectinload(Edition.entries).options(joinedload(Entry.rider), joinedload(Entry.team)),
)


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


def find_published_editions(session: Session) -> dict[EditionStatus, list[Edition]]:
    """Published editions by status, the earliest first."""
    editions = session.scalars(
        select(Edition)
        .where(Edition.is_published)
        .options(joinedload(Edition.race), selectinload(Edition.stages))
    ).all()

    by_status: dict[EditionStatus, list[Edition]] = {status: [] for status in EditionStatus}
    for edition in sorted(editions, key=lambda edition: edition.stages[0].date):
        by_status[edition_status(edition)].append(edition)
    return by_status


def edition_status(edition: Edition) -> EditionStatus:
    return find_edition_status([stage.state for stage in edition.stages])


def find_edition(session: Session, edition_id: int) -> Edition:
    """One published edition with its start list."""
    edition = session.scalar(
        select(Edition)
        .where(Edition.id == edition_id, Edition.is_published)
        .options(*WITH_START_LIST)
    )
    if edition is None:
        raise NotFoundError("This race does not exist.")
    return edition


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
    edition = find_edition(session, edition_id)
    official_results = (
        select(Stage, StageResult)
        .join(StageResult, StageResult.stage_id == Stage.id)
        .where(Stage.edition_id == edition.id, Stage.state == StageState.OFFICIAL)
    )
    winners = session.execute(official_results.where(StageResult.position == 1))
    left_the_race = session.execute(
        official_results.where(StageResult.status != ResultStatus.FINISHED)
    )
    entries = {entry.id: entry for entry in edition.entries}
    return EditionOverview(
        edition=edition,
        winners={stage.id: entries[result.entry_id] for stage, result in winners},
        withdrawals={
            result.entry_id: Withdrawal(stage.number, result.status)
            for stage, result in left_the_race
        },
    )
