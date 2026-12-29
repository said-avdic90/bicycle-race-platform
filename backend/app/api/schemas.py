"""Answers used by more than one route."""

from collections.abc import Iterable, Mapping
from datetime import date

from pydantic import BaseModel, ConfigDict

from app.domain.edition_status import EditionStatus
from app.domain.live_race import RiderGap
from app.domain.types import RaceType, StageState, StageType
from app.models import Edition, Entry
from app.services.editions import edition_status
from app.services.live_stage import LiveRace


class StageSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    number: int
    date: date
    type: StageType
    distance_km: float
    state: StageState


class EditionSummary(BaseModel):
    id: int
    name: str
    year: int
    type: RaceType
    status: EditionStatus
    start_date: date
    end_date: date
    stage_count: int
    # The first stage without an official result. Empty when the race is finished.
    next_stage: StageSummary | None


class TeamSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class EntrySummary(BaseModel):
    """A rider in one race, with the team they ride for in it (RACE-9)."""

    id: int
    bib_number: int
    rider_id: int
    rider_name: str
    team_id: int
    team_name: str


class GapRow(BaseModel):
    position: int
    entry: EntrySummary
    gap_seconds: int


class RaceProgress(BaseModel):
    """Where the first rider is. The page moves them on at this speed until the next answer."""

    kilometre: float
    # For one second of real time. Zero while the stage is paused.
    kilometres_per_second: float


def summarise_edition(edition: Edition) -> EditionSummary:
    remaining = [stage for stage in edition.stages if stage.state is not StageState.OFFICIAL]
    return EditionSummary(
        id=edition.id,
        name=edition.race.name,
        year=edition.year,
        type=edition.race.type,
        status=edition_status(edition),
        start_date=edition.stages[0].date,
        end_date=edition.stages[-1].date,
        stage_count=len(edition.stages),
        next_stage=StageSummary.model_validate(remaining[0]) if remaining else None,
    )


def summarise_entries(edition: Edition) -> dict[int, EntrySummary]:
    return {entry.id: summarise_entry(entry) for entry in edition.entries}


def summarise_entry(entry: Entry) -> EntrySummary:
    return EntrySummary(
        id=entry.id,
        bib_number=entry.bib_number,
        rider_id=entry.rider_id,
        rider_name=entry.rider.name,
        team_id=entry.team_id,
        team_name=entry.team.name,
    )


def gap_rows(gaps: Iterable[RiderGap], entries: Mapping[int, EntrySummary]) -> list[GapRow]:
    return [
        GapRow(position=row.position, entry=entries[row.entry_id], gap_seconds=row.gap_seconds)
        for row in gaps
    ]


def race_progress(live_race: LiveRace) -> RaceProgress:
    return RaceProgress(
        kilometre=live_race.kilometre, kilometres_per_second=live_race.kilometres_per_second
    )
