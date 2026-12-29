from collections.abc import Mapping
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
from app.domain.stage_results import StageResultData, finishers_in_order
from app.models import Edition, Stage, Waypoint
from app.services.editions import find_edition
from app.services.errors import NotFoundError


@dataclass(frozen=True)
class Standings:
    edition: Edition
    # Zero before the first official result.
    after_stage: int
    classifications: Classifications


@dataclass(frozen=True)
class RacePlaces:
    """Public places in a whole race, by entry and by team."""

    after_stage: int
    # In the general classification, or in the result of a one-day race.
    riders: Mapping[int, int]
    # In the team classification, which a one-day race does not have (CLS-4).
    teams: Mapping[int, int]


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


def find_race_places(session: Session, edition: Edition) -> RacePlaces:
    after_stage = count_public_stages(stage.state for stage in edition.stages)
    data = load_edition_data(session, edition, after_stage)
    classifications = calculate_classifications(data)
    if classifications is None:
        riders = {
            result.entry_id: result.position
            for stage in data.stages
            for result in finishers_in_order(stage.results)
        }
        return RacePlaces(after_stage, riders, teams={})
    return RacePlaces(
        after_stage,
        riders={row.entry_id: row.position for row in classifications.general},
        teams={row.team_id: row.position for row in classifications.team},
    )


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
        results=result_data(stage),
        waypoints=tuple(
            WaypointData(
                waypoint.kind,
                waypoint.category,
                tuple(result.entry_id for result in waypoint.results),
            )
            for waypoint in stage.waypoints
        ),
    )


def result_data(stage: Stage) -> tuple[StageResultData, ...]:
    return tuple(
        StageResultData(result.entry_id, result.status, result.position, result.time_seconds)
        for result in stage.results
    )
