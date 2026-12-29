"""How an organiser sets up a race: its name and type, and stages with sprints and climbs."""

from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.domain.edition_status import EditionStatus
from app.domain.limits import MAX_STAGE_KM
from app.domain.scoring import CLIMB_POINTS_BY_CATEGORY
from app.domain.types import RaceType, StageType, WaypointKind
from app.models import Edition, Race, Stage, Waypoint
from app.services.editions import WITH_START_LIST, edition_status, lock_edition
from app.services.errors import (
    ConflictError,
    InvalidRequestError,
    NotAllowedError,
    NotFoundError,
)


@dataclass(frozen=True)
class RaceSetup:
    name: str
    type: RaceType


@dataclass(frozen=True)
class WaypointSetup:
    kind: WaypointKind
    category: int | None
    kilometre: float


@dataclass(frozen=True)
class StageSetup:
    date: date
    type: StageType
    distance_km: float
    waypoints: Sequence[WaypointSetup]


def find_own_editions(session: Session, organiser_id: int) -> list[Edition]:
    """Everything this organiser created, the latest first. A race without stages is the newest."""
    editions = session.scalars(
        select(Edition)
        .where(Edition.organiser_id == organiser_id)
        .options(joinedload(Edition.race), selectinload(Edition.stages))
    )
    return sorted(
        editions,
        key=lambda edition: (edition.stages[0].date if edition.stages else date.max, edition.id),
        reverse=True,
    )


def find_own_edition(session: Session, organiser_id: int, edition_id: int) -> Edition:
    """One race of this organiser, published or not (ACC-5)."""
    edition = session.scalar(
        select(Edition)
        .where(Edition.id == edition_id)
        .options(*WITH_START_LIST, selectinload(Edition.stages).selectinload(Stage.waypoints))
    )
    is_own = edition is not None and edition.organiser_id == organiser_id
    if edition is None or not (is_own or edition.is_published):
        raise NotFoundError("This race does not exist.")
    if not is_own:
        raise NotAllowedError("You can change only the races you created.")
    return edition


def can_edit(edition: Edition) -> bool:
    """A race is locked once its first stage starts (RACE-5)."""
    return edition_status(edition) is EditionStatus.UPCOMING


def lock_own_edition(session: Session, organiser_id: int, edition_id: int) -> Edition:
    """Load a race for a change. A commissaire cannot start it in the meantime."""
    lock_edition(session, edition_id)
    edition = find_own_edition(session, organiser_id, edition_id)
    if not can_edit(edition):
        raise ConflictError("The race has started, so it can no longer be changed.")
    return edition


def create_edition(
    session: Session, organiser_id: int, setup: RaceSetup, current_year: int
) -> Edition:
    """Create a draft (RACE-1). The current year stands in until there is a first stage."""
    check_name(setup)
    race = Race(name=setup.name, type=setup.type)
    session.add(race)
    session.flush()
    edition = Edition(race_id=race.id, year=current_year, organiser_id=organiser_id)
    session.add(edition)
    session.commit()
    return edition


def change_edition(session: Session, organiser_id: int, edition_id: int, setup: RaceSetup) -> None:
    edition = lock_own_edition(session, organiser_id, edition_id)
    check_name(setup)
    if setup.type is RaceType.ONE_DAY and len(edition.stages) > 1:
        raise ConflictError("A one-day race has exactly one stage. Remove the others first.")
    edition.race.name = setup.name
    edition.race.type = setup.type
    session.commit()


def publish_edition(session: Session, organiser_id: int, edition_id: int) -> None:
    """Show the race to everyone. There is no way back to a draft (RACE-1)."""
    edition = lock_own_edition(session, organiser_id, edition_id)
    if edition.is_published:
        raise ConflictError("This race is already published.")
    if not edition.stages:
        raise ConflictError("A race needs at least one stage before it can be published.")
    edition.is_published = True
    session.commit()


def add_stage(session: Session, organiser_id: int, edition_id: int, setup: StageSetup) -> None:
    edition = lock_own_edition(session, organiser_id, edition_id)
    if edition.race.type is RaceType.ONE_DAY and edition.stages:
        raise ConflictError("A one-day race has exactly one stage.")
    stage = Stage(number=len(edition.stages) + 1)
    write_stage(stage, setup)
    edition.stages.append(stage)
    # The new stage gets its id, which says when it was added.
    session.flush()
    arrange_stages(edition)
    session.commit()


def change_stage(session: Session, organiser_id: int, stage_id: int, setup: StageSetup) -> None:
    stage = lock_own_stage(session, organiser_id, stage_id)
    write_stage(stage, setup)
    arrange_stages(stage.edition)
    session.commit()


def remove_stage(session: Session, organiser_id: int, stage_id: int) -> None:
    stage = lock_own_stage(session, organiser_id, stage_id)
    edition = stage.edition
    if edition.is_published and len(edition.stages) == 1:
        raise ConflictError("A published race needs at least one stage.")
    edition.stages.remove(stage)
    session.delete(stage)
    arrange_stages(edition)
    session.commit()


def lock_own_stage(session: Session, organiser_id: int, stage_id: int) -> Stage:
    not_found = NotFoundError("This stage does not exist.")
    edition_id = session.scalar(select(Stage.edition_id).where(Stage.id == stage_id))
    if edition_id is None:
        raise not_found
    edition = lock_own_edition(session, organiser_id, edition_id)
    stage = next((stage for stage in edition.stages if stage.id == stage_id), None)
    if stage is None:
        # Another tab has removed it while this request waited for the lock.
        raise not_found
    return stage


def write_stage(stage: Stage, setup: StageSetup) -> None:
    check_route(setup)
    stage.date = setup.date
    stage.type = setup.type
    stage.distance_km = setup.distance_km
    stage.waypoints = [
        Waypoint(kind=waypoint.kind, category=waypoint.category, kilometre=waypoint.kilometre)
        for waypoint in setup.waypoints
    ]


def arrange_stages(edition: Edition) -> None:
    """Number the stages by date and take the year from the first one (RACE-3)."""
    in_order = sorted(edition.stages, key=lambda stage: (stage.date, stage.id))
    for number, stage in enumerate(in_order, start=1):
        stage.number = number
    if in_order:
        edition.year = in_order[0].date.year


def check_name(setup: RaceSetup) -> None:
    if not setup.name:
        raise InvalidRequestError("Enter the name of the race.")


def check_route(setup: StageSetup) -> None:
    """The distance (RACE-3) and what lies along the way (RACE-4)."""
    if not 0 < setup.distance_km <= MAX_STAGE_KM:
        raise InvalidRequestError(
            f"The distance must be more than 0 and at most {MAX_STAGE_KM} km."
        )
    for waypoint in setup.waypoints:
        check_waypoint(waypoint, setup.distance_km)
    if len({waypoint.kilometre for waypoint in setup.waypoints}) < len(setup.waypoints):
        raise InvalidRequestError("Two sprints or climbs cannot be at the same kilometre.")


def check_waypoint(waypoint: WaypointSetup, distance_km: float) -> None:
    if not 0 < waypoint.kilometre < distance_km:
        raise InvalidRequestError("Sprints and climbs must lie between the start and the finish.")
    if waypoint.kind is WaypointKind.SPRINT and waypoint.category is not None:
        raise InvalidRequestError("Only a climb has a category.")
    if waypoint.kind is WaypointKind.CLIMB and waypoint.category not in CLIMB_POINTS_BY_CATEGORY:
        raise InvalidRequestError("Every climb needs a category from 1 to 3.")
