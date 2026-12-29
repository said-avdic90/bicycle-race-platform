from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.domain.classifications import (
    Classifications,
    EditionData,
    EntryData,
    StageData,
    WaypointData,
    calculate_classifications,
)
from app.domain.edition_status import count_public_stages
from app.domain.stage_results import StageResultData
from app.models import Edition, Stage, Waypoint
from app.services.editions import find_edition
from app.services.errors import NotFoundError


@dataclass(frozen=True)
class Standings:
    edition: Edition
    # Zero before the first official result.
    after_stage: int
    classifications: Classifications


def find_standings(session: Session, edition_id: int, after_stage: int | None) -> Standings:
    """Public standings after the given stage, or after the last one that counts."""
    edition = find_edition(session, edition_id)
    public_stages = count_public_stages(stage.state for stage in edition.stages)
    if after_stage is None:
        after_stage = public_stages
    elif after_stage > public_stages:
        raise NotFoundError("There are no official standings after this stage.")

    classifications = calculate_classifications(load_edition_data(session, edition, after_stage))
    if classifications is None:
        raise NotFoundError("A one-day race has no classifications.")
    return Standings(edition, after_stage, classifications)


def load_edition_data(session: Session, edition: Edition, stage_count: int) -> EditionData:
    stages = session.scalars(
        select(Stage)
        .where(Stage.edition_id == edition.id, Stage.number <= stage_count)
        .order_by(Stage.number)
        .options(
            selectinload(Stage.results),
            selectinload(Stage.waypoints).selectinload(Waypoint.results),
        )
    )
    return EditionData(
        race_type=edition.race.type,
        year=edition.year,
        entries=tuple(
            EntryData(entry.id, entry.team_id, entry.rider.birth_date.year)
            for entry in edition.entries
        ),
        stages=tuple(stage_data(stage) for stage in stages),
    )


def stage_data(stage: Stage) -> StageData:
    return StageData(
        results=tuple(
            StageResultData(result.entry_id, result.status, result.position, result.time_seconds)
            for result in stage.results
        ),
        waypoints=tuple(
            WaypointData(
                waypoint.kind,
                waypoint.category,
                tuple(result.entry_id for result in waypoint.results),
            )
            for waypoint in stage.waypoints
        ),
    )
