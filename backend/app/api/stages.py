from collections.abc import Mapping, Sequence
from http import HTTPStatus

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.api.dependencies import CurrentTime, DatabaseSession, finish_stages, require
from app.api.schemas import (
    EntrySummary,
    GapRow,
    RaceProgress,
    StageSummary,
    gap_rows,
    race_progress,
    summarise_entries,
)
from app.domain.live_race import GroupKind, RiderGap
from app.domain.permissions import Permission
from app.domain.scoring import waypoint_points
from app.domain.types import ClockSpeed, LiveEventKind, RaceType, ResultStatus, WaypointKind
from app.models import Stage, Waypoint
from app.services.live_stage import LiveRace
from app.services.stage_control import change_clock, start_stage
from app.services.stages import find_stage_overview

router = APIRouter(dependencies=[Depends(require(Permission.SEE_RACES)), Depends(finish_stages)])
can_run_stages = Depends(require(Permission.RUN_STAGES))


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


class GroupDetails(BaseModel):
    kind: GroupKind
    kilometre: float
    gap_seconds: int
    # In the order on the road.
    entries: list[EntrySummary]


class Clock(BaseModel):
    speed: ClockSpeed
    is_running: bool


class LiveDetails(BaseModel):
    progress: RaceProgress
    clock: Clock
    groups: list[GroupDetails]
    # Empty in a one-day race.
    virtual_general: list[GapRow]


class ClockChange(Clock):
    # The version of the stage the user saw. A newer one means someone else has changed it.
    version: int


class EventDetails(BaseModel):
    id: int
    version: int
    kind: LiveEventKind
    kilometre: float
    note: str | None
    entries: list[EntrySummary]


class StageDetails(StageSummary):
    version: int
    edition_id: int
    edition_name: str
    edition_year: int
    edition_type: RaceType
    waypoints: list[WaypointDetails]
    # Empty until the result is official, as are the places at sprints and climbs.
    results: list[ResultRow]
    # Why a scheduled stage cannot start yet.
    start_problem: str | None
    # The order on the road, or the unofficial result after the finish.
    top_ten: list[GapRow]
    # Empty unless the stage is live.
    live: LiveDetails | None
    # The latest first.
    events: list[EventDetails]


# The answer includes the full live stage.
@router.get("/stages/{stage_id}", dependencies=[Depends(require(Permission.SEE_FULL_LIVE_STAGE))])
def get_stage(stage_id: int, session: DatabaseSession, now: CurrentTime) -> StageDetails:
    overview = find_stage_overview(session, stage_id, now)
    stage = overview.stage
    entries = summarise_entries(stage.edition)
    return StageDetails(
        **StageSummary.model_validate(stage).model_dump(),
        version=stage.version,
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
        start_problem=overview.start_problem,
        top_ten=gap_rows(overview.top_ten, entries),
        live=live_details(stage, overview.live_race, overview.virtual_general, entries)
        if overview.live_race
        else None,
        events=[
            EventDetails(
                id=event.id,
                version=event.version,
                kind=event.kind,
                kilometre=event.kilometre,
                note=event.note,
                entries=[entries[rider.entry_id] for rider in event.entries],
            )
            for event in stage.events
        ],
    )


def live_details(
    stage: Stage,
    live_race: LiveRace,
    virtual_general: Sequence[RiderGap],
    entries: Mapping[int, EntrySummary],
) -> LiveDetails:
    return LiveDetails(
        progress=race_progress(live_race),
        clock=Clock(speed=stage.clock_speed, is_running=stage.clock_started_at is not None),
        groups=[
            GroupDetails(
                kind=kind,
                kilometre=group.kilometre,
                gap_seconds=group.gap_seconds,
                entries=[entries[entry_id] for entry_id in group.entry_ids],
            )
            for kind, group in zip(live_race.kinds, live_race.groups, strict=True)
        ],
        virtual_general=gap_rows(virtual_general, entries),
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


@router.post(
    "/stages/{stage_id}/start", dependencies=[can_run_stages], status_code=HTTPStatus.NO_CONTENT
)
def post_start(stage_id: int, session: DatabaseSession, now: CurrentTime) -> None:
    start_stage(session, stage_id, now)


@router.patch(
    "/stages/{stage_id}/clock", dependencies=[can_run_stages], status_code=HTTPStatus.NO_CONTENT
)
def patch_clock(
    stage_id: int, change: ClockChange, session: DatabaseSession, now: CurrentTime
) -> None:
    change_clock(
        session,
        stage_id,
        version=change.version,
        is_running=change.is_running,
        speed=change.speed,
        now=now,
    )
