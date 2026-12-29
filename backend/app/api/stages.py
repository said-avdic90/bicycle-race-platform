from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.api.dependencies import DatabaseSession, require
from app.api.schemas import EntrySummary, StageSummary, summarise_entries
from app.domain.permissions import Permission
from app.domain.scoring import waypoint_points
from app.domain.types import RaceType, ResultStatus, WaypointKind
from app.models import Waypoint
from app.services.stages import find_stage_overview

router = APIRouter(dependencies=[Depends(require(Permission.SEE_RACES))])


class ResultRow(BaseModel):
    entry: EntrySummary
    status: ResultStatus
    # All three are empty for a rider who has no position on the stage.
    position: int | None
    time_seconds: int | None
    gap_seconds: int | None


class WaypointPlace(BaseModel):
    position: int
    entry: EntrySummary
    points: int


class WaypointDetails(BaseModel):
    id: int
    kind: WaypointKind
    category: int | None
    kilometre: float
    # The places that earn points.
    places: list[WaypointPlace]


class StageDetails(StageSummary):
    edition_id: int
    edition_name: str
    edition_year: int
    edition_type: RaceType
    waypoints: list[WaypointDetails]
    # Empty until the result is official, as are the places at sprints and climbs.
    results: list[ResultRow]


@router.get("/stages/{stage_id}")
def get_stage(stage_id: int, session: DatabaseSession) -> StageDetails:
    overview = find_stage_overview(session, stage_id)
    stage = overview.stage
    entries = summarise_entries(stage.edition)
    return StageDetails(
        **StageSummary.model_validate(stage).model_dump(),
        edition_id=stage.edition_id,
        edition_name=stage.edition.race.name,
        edition_year=stage.edition.year,
        edition_type=stage.edition.race.type,
        waypoints=[
            WaypointDetails(
                id=waypoint.id,
                kind=waypoint.kind,
                category=waypoint.category,
                kilometre=waypoint.kilometre,
                places=waypoint_places(waypoint, entries) if overview.is_official else [],
            )
            for waypoint in stage.waypoints
        ],
        results=[
            ResultRow(
                entry=entries[result.entry_id],
                status=result.status,
                position=result.position,
                time_seconds=result.time_seconds,
                gap_seconds=overview.gaps.get(result.entry_id),
            )
            for result in (stage.results if overview.is_official else [])
        ],
    )


def waypoint_places(waypoint: Waypoint, entries: dict[int, EntrySummary]) -> list[WaypointPlace]:
    places = (
        WaypointPlace(
            position=result.position,
            entry=entries[result.entry_id],
            points=waypoint_points(waypoint.kind, waypoint.category, result.position),
        )
        for result in waypoint.results
    )
    return [place for place in places if place.points > 0]
