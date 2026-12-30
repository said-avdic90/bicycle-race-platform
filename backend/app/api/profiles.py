from datetime import date

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict

from app.api.dependencies import DatabaseSession, finish_stages, require
from app.api.schemas import (
    EditionSummary,
    EntrySummary,
    RiderSummary,
    TeamSummary,
    summarise_edition,
    summarise_entry,
)
from app.domain.permissions import Permission
from app.domain.types import ResultStatus, RiderType
from app.services.profiles import RiderRace, TeamRace, find_rider_profile, find_team_profile

router = APIRouter(dependencies=[Depends(require(Permission.SEE_PROFILES)), Depends(finish_stages)])


class CountrySummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    name: str
    # The address of the picture.
    flag: str


class RiderStageRow(BaseModel):
    stage_id: int
    stage_number: int
    status: ResultStatus
    # Both are empty for a rider who has no position on the stage.
    position: int | None
    gap_seconds: int | None


class RiderRaceRow(BaseModel):
    edition: EditionSummary
    team: TeamSummary
    # Zero before the first official result.
    after_stage: int
    # In the general classification, or in the result of a one-day race.
    place: int | None
    stages: list[RiderStageRow]


class RiderDetails(BaseModel):
    id: int
    name: str
    country: CountrySummary
    birth_date: date
    type: RiderType
    team: TeamSummary | None
    stage_wins: int
    best_stage_place: int | None
    races_finished: int
    races: list[RiderRaceRow]


class TeamRaceRow(BaseModel):
    edition: EditionSummary
    # Zero before the first official result.
    after_stage: int
    # In the team classification.
    place: int | None
    best_rider: EntrySummary | None
    best_rider_place: int | None


class TeamRiderSummary(RiderSummary):
    country: CountrySummary


class TeamDetails(BaseModel):
    id: int
    name: str
    country: CountrySummary
    riders: list[TeamRiderSummary]
    stage_wins: int
    best_stage_place: int | None
    races: list[TeamRaceRow]


@router.get("/riders/{rider_id}")
def get_rider(rider_id: int, session: DatabaseSession) -> RiderDetails:
    profile = find_rider_profile(session, rider_id)
    return RiderDetails(
        id=profile.rider.id,
        name=profile.rider.name,
        country=CountrySummary.model_validate(profile.rider.country),
        birth_date=profile.rider.birth_date,
        type=profile.rider.type,
        team=TeamSummary.model_validate(profile.team) if profile.team else None,
        stage_wins=profile.stage_statistics.wins,
        best_stage_place=profile.stage_statistics.best_place,
        races_finished=profile.races_finished,
        races=[rider_race_row(race) for race in profile.races],
    )


def rider_race_row(race: RiderRace) -> RiderRaceRow:
    return RiderRaceRow(
        edition=summarise_edition(race.edition),
        team=TeamSummary.model_validate(race.entry.team),
        after_stage=race.after_stage,
        place=race.place,
        stages=[
            RiderStageRow(
                stage_id=official.stage.id,
                stage_number=official.stage.number,
                status=official.result.status,
                position=official.result.position,
                gap_seconds=official.gap_seconds,
            )
            for official in race.results
        ],
    )


@router.get("/teams/{team_id}")
def get_team(team_id: int, session: DatabaseSession) -> TeamDetails:
    profile = find_team_profile(session, team_id)
    return TeamDetails(
        id=profile.team.id,
        name=profile.team.name,
        country=CountrySummary.model_validate(profile.team.country),
        riders=[TeamRiderSummary.model_validate(rider) for rider in profile.riders],
        stage_wins=profile.stage_statistics.wins,
        best_stage_place=profile.stage_statistics.best_place,
        races=[team_race_row(race) for race in profile.races],
    )


def team_race_row(race: TeamRace) -> TeamRaceRow:
    return TeamRaceRow(
        edition=summarise_edition(race.edition),
        after_stage=race.after_stage,
        place=race.place,
        best_rider=summarise_entry(race.best_rider) if race.best_rider else None,
        best_rider_place=race.best_rider_place,
    )
