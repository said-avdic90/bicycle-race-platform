from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.domain.edition_status import EditionStatus, find_edition_status
from app.models import Edition


@dataclass(frozen=True)
class HomeEditions:
    active: list[Edition]
    upcoming: list[Edition]


def find_home_editions(session: Session) -> HomeEditions:
    """Published editions that are not finished, the earliest first."""
    editions = session.scalars(
        select(Edition)
        .where(Edition.is_published)
        .options(joinedload(Edition.race), selectinload(Edition.stages))
    ).all()

    by_status: dict[EditionStatus, list[Edition]] = {status: [] for status in EditionStatus}
    for edition in sorted(editions, key=lambda edition: edition.stages[0].date):
        status = find_edition_status([stage.state for stage in edition.stages])
        by_status[status].append(edition)
    return HomeEditions(
        active=by_status[EditionStatus.ACTIVE], upcoming=by_status[EditionStatus.UPCOMING]
    )
