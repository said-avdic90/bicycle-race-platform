from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from app.api.dependencies import DatabaseSession, finish_stages, require
from app.api.schemas import (
    EditionSummary,
    EntrySummary,
    StageSummary,
    WaypointSummary,
    summarise_edition,
    summarise_entries,
    summarise_entry,
)
from app.domain.classifications import RiderPoints, RiderTime
from app.domain.edition_status import EditionStatus
from app.domain.permissions import Permission
from app.domain.types import ResultStatus
from app.models import Entry, Stage
from app.services.editions import Withdrawal, find_edition_overview
from app.services.race_list import ListedEdition, find_race_list
from app.services.standings import find_standings

router = APIRouter(dependencies=[Depends(require(Permission.SEE_RACES)), Depends(finish_stages)])


class StageOutline(StageSummary):
    """What the profile of a stage is sketched from (RACE-11)."""

    waypoints: list[WaypointSummary]


class RaceLeaderSummary(BaseModel):
    entry: EntrySummary
    after_stage: int


class ListedEditionSummary(EditionSummary):
    stages: list[StageOutline]
    # The winner when the race is finished. Empty before the first official result.
    leader: RaceLeaderSummary | None


class Editions(BaseModel):
    active: list[ListedEditionSummary]
    upcoming: list[ListedEditionSummary]
    finished: list[ListedEditionSummary]


class StageRow(StageOutline):
    # Empty until the result is official.
    winner: EntrySummary | None


class StartListRow(BaseModel):
    entry: EntrySummary
    # Both are empty for a rider who is still in the race.
    left_on_stage: int | None
    left_with_status: ResultStatus | None


class EditionDetails(EditionSummary):
    stages: list[StageRow]
    start_list: list[StartListRow]


class TimeRow(BaseModel):
    position: int
    entry: EntrySummary
    time_seconds: int
    gap_seconds: int


class PointsRow(BaseModel):
    position: int
    entry: EntrySummary
    points: int


class TeamRow(BaseModel):
    position: int
    team_id: int
    team_name: str
    time_seconds: int
    gap_seconds: int


class Standings(BaseModel):
    # Zero before the first official result.
    after_stage: int
    general: list[TimeRow]
    points: list[PointsRow]
    mountains: list[PointsRow]
    youth: list[TimeRow]
    team: list[TeamRow]


@router.get("/editions")
def get_editions(session: DatabaseSession) -> Editions:
    race_list = find_race_list(session)
    return Editions(
        active=[summarise_listed(listed) for listed in race_list[EditionStatus.ACTIVE]],
        upcoming=[summarise_listed(listed) for listed in race_list[EditionStatus.UPCOMING]],
        finished=[summarise_listed(listed) for listed in race_list[EditionStatus.FINISHED]],
    )


def summarise_listed(listed: ListedEdition) -> ListedEditionSummary:
    leader = listed.leader
    return ListedEditionSummary(
        **summarise_edition(listed.edition).model_dump(),
        stages=[stage_outline(stage) for stage in listed.edition.stages],
        leader=RaceLeaderSummary(
            entry=summarise_entry(leader.entry), after_stage=leader.after_stage
        )
        if leader
        else None,
    )


@router.get("/editions/{edition_id}")
def get_edition(edition_id: int, session: DatabaseSession) -> EditionDetails:
    overview = find_edition_overview(session, edition_id)
    edition = overview.edition
    return EditionDetails(
        **summarise_edition(edition).model_dump(),
        stages=[stage_row(stage, overview.winners.get(stage.id)) for stage in edition.stages],
        start_list=[
            start_list_row(entry, overview.withdrawals.get(entry.id)) for entry in edition.entries
        ],
    )


def stage_outline(stage: Stage) -> StageOutline:
    return StageOutline(
        **StageSummary.model_validate(stage).model_dump(),
        waypoints=[WaypointSummary.model_validate(waypoint) for waypoint in stage.waypoints],
    )


def stage_row(stage: Stage, winner: Entry | None) -> StageRow:
    return StageRow(
        **stage_outline(stage).model_dump(),
        winner=summarise_entry(winner) if winner else None,
    )


def start_list_row(entry: Entry, withdrawal: Withdrawal | None) -> StartListRow:
    return StartListRow(
        entry=summarise_entry(entry),
        left_on_stage=withdrawal.stage_number if withdrawal else None,
        left_with_status=withdrawal.status if withdrawal else None,
    )


@router.get("/editions/{edition_id}/classifications")
def get_classifications(
    edition_id: int,
    session: DatabaseSession,
    after_stage: Annotated[int | None, Query(ge=1)] = None,
) -> Standings:
    standings = find_standings(session, edition_id, after_stage)
    entries = summarise_entries(standings.edition)
    team_names = {entry.team_id: entry.team.name for entry in standings.edition.entries}

    def time_row(row: RiderTime) -> TimeRow:
        return TimeRow(
            position=row.position,
            entry=entries[row.entry_id],
            time_seconds=row.time_seconds,
            gap_seconds=row.gap_seconds,
        )

    def points_row(row: RiderPoints) -> PointsRow:
        return PointsRow(position=row.position, entry=entries[row.entry_id], points=row.points)

    classifications = standings.classifications
    return Standings(
        after_stage=standings.after_stage,
        general=[time_row(row) for row in classifications.general],
        points=[points_row(row) for row in classifications.points],
        mountains=[points_row(row) for row in classifications.mountains],
        youth=[time_row(row) for row in classifications.youth],
        team=[
            TeamRow(
                position=row.position,
                team_id=row.team_id,
                team_name=team_names[row.team_id],
                time_seconds=row.time_seconds,
                gap_seconds=row.gap_seconds,
            )
            for row in classifications.team
        ],
    )
