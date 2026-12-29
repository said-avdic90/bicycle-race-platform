from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.api.dependencies import DatabaseSession, SignedInAccount, finish_stages, require
from app.api.profiles import (
    RiderRaceRow,
    RiderStageRow,
    TeamRaceRow,
    rider_race_row,
    team_race_row,
)
from app.api.schemas import (
    EditionSummary,
    EntrySummary,
    RiderSummary,
    TeamSummary,
    summarise_edition,
    summarise_entry,
)
from app.domain.permissions import Permission
from app.domain.types import ResultStatus, StageType
from app.services.my_panel import (
    CurrentRiderRace,
    CurrentTeamRace,
    TeamRider,
    find_rider_panel,
    find_team_panel,
)

router = APIRouter(dependencies=[Depends(finish_stages)])


class MyStageRow(RiderStageRow):
    stage_type: StageType
    # After this stage, or in the result of a one-day race. Empty without a place.
    general_place: int | None


class MyCurrentRace(RiderRaceRow):
    # Behind the leader, or behind the winner of a one-day race. Empty without a place.
    gap_seconds: int | None
    best_stage_place: int | None
    stages: list[MyStageRow]


class MyRaces(BaseModel):
    rider: RiderSummary
    # Both are empty for a rider who is not in any race.
    current: MyCurrentRace | None
    other_races: list[RiderRaceRow]


class TeamRiderRow(BaseModel):
    entry: EntrySummary
    # Both are empty for a rider who is still in the race.
    left_on_stage: int | None
    left_with_status: ResultStatus | None
    # On the last stage that counts.
    stage_place: int | None
    # In the general classification, or in the result of a one-day race.
    place: int | None
    gap_seconds: int | None


class TeamCurrentRace(BaseModel):
    edition: EditionSummary
    # Zero before the first official result.
    after_stage: int
    # In the team classification.
    place: int | None
    stage_wins: int
    best_stage_place: int | None
    still_racing: int
    riders: list[TeamRiderRow]


class MyTeam(BaseModel):
    team: TeamSummary
    # Both are empty for a team that is not in any race.
    current: TeamCurrentRace | None
    other_races: list[TeamRaceRow]


@router.get("/me/races", dependencies=[Depends(require(Permission.SEE_MY_RACES))])
def get_my_races(session: DatabaseSession, account: SignedInAccount) -> MyRaces:
    panel = find_rider_panel(session, account.rider_id)
    return MyRaces(
        rider=RiderSummary.model_validate(panel.rider),
        current=my_current_race(panel.current) if panel.current else None,
        other_races=[rider_race_row(race) for race in panel.other_races],
    )


def my_current_race(current: CurrentRiderRace) -> MyCurrentRace:
    row = rider_race_row(current.race)
    types = {stage.id: stage.type for stage in current.race.edition.stages}
    return MyCurrentRace(
        **row.model_dump(exclude={"stages"}),
        gap_seconds=current.gap_seconds,
        best_stage_place=current.best_stage_place,
        stages=[
            MyStageRow(
                **stage.model_dump(),
                stage_type=types[stage.stage_id],
                general_place=current.general_places.get(stage.stage_id),
            )
            for stage in row.stages
        ],
    )


@router.get("/me/team", dependencies=[Depends(require(Permission.SEE_MY_TEAM))])
def get_my_team(session: DatabaseSession, account: SignedInAccount) -> MyTeam:
    panel = find_team_panel(session, account.team_id)
    return MyTeam(
        team=TeamSummary.model_validate(panel.team),
        current=team_current_race(panel.current) if panel.current else None,
        other_races=[team_race_row(race) for race in panel.other_races],
    )


def team_current_race(current: CurrentTeamRace) -> TeamCurrentRace:
    return TeamCurrentRace(
        edition=summarise_edition(current.race.edition),
        after_stage=current.race.after_stage,
        place=current.race.place,
        stage_wins=current.stage_statistics.wins,
        best_stage_place=current.stage_statistics.best_place,
        still_racing=sum(rider.withdrawal is None for rider in current.riders),
        riders=[team_rider_row(rider) for rider in current.riders],
    )


def team_rider_row(rider: TeamRider) -> TeamRiderRow:
    withdrawal = rider.withdrawal
    return TeamRiderRow(
        entry=summarise_entry(rider.entry),
        left_on_stage=withdrawal.stage_number if withdrawal else None,
        left_with_status=withdrawal.status if withdrawal else None,
        stage_place=rider.stage_place,
        place=rider.place,
        gap_seconds=rider.gap_seconds,
    )
