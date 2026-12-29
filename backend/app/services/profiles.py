from collections.abc import Iterable, Sequence
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.edition_status import EditionStatus
from app.domain.stage_results import gaps_to_winner
from app.domain.statistics import StageStatistics, calculate_stage_statistics
from app.domain.types import StageState
from app.models import Edition, Entry, Rider, Stage, StageResult, Team
from app.services.editions import edition_status, find_editions_with
from app.services.errors import NotFoundError
from app.services.standings import find_race_places, result_data


@dataclass(frozen=True)
class OfficialResult:
    stage: Stage
    result: StageResult
    # Empty for a rider without a position.
    gap_seconds: int | None


@dataclass(frozen=True)
class RiderRace:
    edition: Edition
    entry: Entry
    after_stage: int
    # In the general classification, or in the result of a one-day race.
    place: int | None
    results: Sequence[OfficialResult]


@dataclass(frozen=True)
class RiderProfile:
    rider: Rider
    team: Team | None
    races: Sequence[RiderRace]
    stage_statistics: StageStatistics
    races_finished: int


@dataclass(frozen=True)
class TeamRace:
    edition: Edition
    after_stage: int
    # In the team classification.
    place: int | None
    best_rider: Entry | None
    best_rider_place: int | None


@dataclass(frozen=True)
class TeamProfile:
    team: Team
    riders: Sequence[Rider]
    races: Sequence[TeamRace]
    stage_statistics: StageStatistics


def find_rider_profile(session: Session, rider_id: int) -> RiderProfile:
    rider = session.get(Rider, rider_id)
    if rider is None:
        raise NotFoundError("This rider does not exist.")

    editions = find_editions_with(session, Entry.rider_id == rider_id)
    races = [rider_race(session, edition, rider_id) for edition in editions]
    return RiderProfile(
        rider=rider,
        team=session.get(Team, rider.current_team_id) if rider.current_team_id else None,
        races=races,
        stage_statistics=calculate_stage_statistics(
            stage_places(official.result for race in races for official in race.results)
        ),
        races_finished=sum(is_finished_by_rider(race) for race in races),
    )


def rider_race(session: Session, edition: Edition, rider_id: int) -> RiderRace:
    entry = next(entry for entry in edition.entries if entry.rider_id == rider_id)
    places = find_race_places(session, edition)
    return RiderRace(
        edition=edition,
        entry=entry,
        after_stage=places.after_stage,
        place=places.riders.get(entry.id),
        results=[
            OfficialResult(stage, result, gaps_to_winner(result_data(stage)).get(entry.id))
            for stage in official_stages(edition)
            for result in stage.results
            if result.entry_id == entry.id
        ],
    )


def is_finished_by_rider(race: RiderRace) -> bool:
    """Only a rider who finished every stage has a place in the whole race (STAT-3)."""
    return edition_status(race.edition) is EditionStatus.FINISHED and race.place is not None


def find_team_profile(session: Session, team_id: int) -> TeamProfile:
    team = session.get(Team, team_id)
    if team is None:
        raise NotFoundError("This team does not exist.")

    editions = find_editions_with(session, Entry.team_id == team_id)
    return TeamProfile(
        team=team,
        riders=session.scalars(
            select(Rider).where(Rider.current_team_id == team_id).order_by(Rider.name)
        ).all(),
        races=[team_race(session, edition, team_id) for edition in editions],
        stage_statistics=calculate_stage_statistics(
            stage_places(
                result for edition in editions for result in team_results(edition, team_id)
            )
        ),
    )


def team_race(session: Session, edition: Edition, team_id: int) -> TeamRace:
    places = find_race_places(session, edition)
    placed_riders = [entry for entry in team_entries(edition, team_id) if entry.id in places.riders]
    best_rider = min(placed_riders, key=lambda entry: places.riders[entry.id], default=None)
    return TeamRace(
        edition=edition,
        after_stage=places.after_stage,
        place=places.teams.get(team_id),
        best_rider=best_rider,
        best_rider_place=places.riders[best_rider.id] if best_rider else None,
    )


def team_results(edition: Edition, team_id: int) -> list[StageResult]:
    entry_ids = {entry.id for entry in team_entries(edition, team_id)}
    return [
        result
        for stage in official_stages(edition)
        for result in stage.results
        if result.entry_id in entry_ids
    ]


def team_entries(edition: Edition, team_id: int) -> list[Entry]:
    """Riders who rode for the team in this race, wherever they ride now (RACE-9)."""
    return [entry for entry in edition.entries if entry.team_id == team_id]


def official_stages(edition: Edition) -> list[Stage]:
    return [stage for stage in edition.stages if stage.state is StageState.OFFICIAL]


def stage_places(results: Iterable[StageResult]) -> list[int]:
    return [result.position for result in results if result.position is not None]
