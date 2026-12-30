from dataclasses import dataclass

from sqlalchemy.orm import Session, selectinload

from app.domain.edition_status import EditionStatus, count_public_stages
from app.models import Edition, Entry, Stage
from app.services.editions import find_edition, find_published_editions
from app.services.standings import find_race_places


@dataclass(frozen=True)
class RaceLeader:
    """First in the general classification, or in the result of a one-day race (CLS-4)."""

    entry: Entry
    after_stage: int


@dataclass(frozen=True)
class ListedEdition:
    edition: Edition
    # Empty before the first official result.
    leader: RaceLeader | None


def find_race_list(session: Session) -> dict[EditionStatus, list[ListedEdition]]:
    """Published editions by status, the earliest first, but the latest first when finished."""
    with_waypoints = selectinload(Edition.stages).selectinload(Stage.waypoints)
    by_status = find_published_editions(session, with_waypoints)
    by_status[EditionStatus.FINISHED].reverse()
    return {
        status: [ListedEdition(edition, find_race_leader(session, edition)) for edition in editions]
        for status, editions in by_status.items()
    }


def find_race_leader(session: Session, edition: Edition) -> RaceLeader | None:
    if count_public_stages(stage.state for stage in edition.stages) == 0:
        return None

    # The start list is read only when there is something to show from it.
    find_edition(session, edition.id)
    places = find_race_places(session, edition)
    first = next((entry for entry in edition.entries if places.riders.get(entry.id) == 1), None)
    return RaceLeader(first, places.after_stage) if first else None
