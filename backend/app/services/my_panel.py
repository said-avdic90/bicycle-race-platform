"""What riders and team staff see about their own races (ACC-6)."""

from collections.abc import Mapping, Sequence
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.domain.edition_status import EditionStatus
from app.domain.stage_results import finishers_in_order
from app.domain.statistics import StageStatistics, calculate_stage_statistics
from app.models import Edition, Entry, Rider, Team
from app.services.editions import (
    Withdrawal,
    edition_status,
    find_edition_overview,
    find_editions_with,
)
from app.services.profiles import (
    RiderRace,
    TeamRace,
    rider_race,
    stage_places,
    team_entries,
    team_race,
    team_results,
)
from app.services.results import load_official_results
from app.services.standings import standings_after_each_stage


@dataclass(frozen=True)
class CurrentRiderRace:
    race: RiderRace
    # Behind the leader, or behind the winner of a one-day race. Empty without a place.
    gap_seconds: int | None
    best_stage_place: int | None
    # After each stage that counts, by stage. A one-day race has the place in its result.
    general_places: Mapping[int, int]


@dataclass(frozen=True)
class RiderPanel:
    rider: Rider
    current: CurrentRiderRace | None
    other_races: Sequence[RiderRace]


@dataclass(frozen=True)
class TeamRider:
    entry: Entry
    # Empty for a rider who is still in the race.
    withdrawal: Withdrawal | None
    # On the last stage that counts.
    stage_place: int | None
    # In the general classification, or in the result of a one-day race.
    place: int | None
    gap_seconds: int | None


@dataclass(frozen=True)
class CurrentTeamRace:
    race: TeamRace
    stage_statistics: StageStatistics
    # The best placed first, and those without a place at the end by bib number.
    riders: Sequence[TeamRider]


@dataclass(frozen=True)
class TeamPanel:
    team: Team
    current: CurrentTeamRace | None
    other_races: Sequence[TeamRace]


def find_rider_panel(session: Session, rider_id: int) -> RiderPanel:
    editions = find_editions_with(session, Entry.rider_id == rider_id)
    current = choose_current(editions)
    return RiderPanel(
        rider=session.get_one(Rider, rider_id),
        current=current_rider_race(session, current, rider_id) if current else None,
        other_races=[
            rider_race(session, edition, rider_id) for edition in editions if edition is not current
        ],
    )


def find_team_panel(session: Session, team_id: int) -> TeamPanel:
    editions = find_editions_with(session, Entry.team_id == team_id)
    current = choose_current(editions)
    return TeamPanel(
        team=session.get_one(Team, team_id),
        current=current_team_race(session, current, team_id) if current else None,
        other_races=[
            team_race(session, edition, team_id) for edition in editions if edition is not current
        ],
    )


def choose_current(editions: Sequence[Edition]) -> Edition | None:
    """The race shown first: the active one, or else the last finished, or else the next (ACC-6).

    The editions come from the latest to the earliest.
    """
    by_status = {
        status: [edition for edition in editions if edition_status(edition) is status]
        for status in EditionStatus
    }
    in_order = [
        *by_status[EditionStatus.ACTIVE],
        *by_status[EditionStatus.FINISHED],
        *reversed(by_status[EditionStatus.UPCOMING]),
    ]
    return in_order[0] if in_order else None


def current_rider_race(session: Session, edition: Edition, rider_id: int) -> CurrentRiderRace:
    race = rider_race(session, edition, rider_id)
    after_each_stage = standings_after_each_stage(session, edition)
    now = after_each_stage[-1].get(race.entry.id) if after_each_stage else None
    return CurrentRiderRace(
        race=race,
        gap_seconds=now.gap_seconds if now else None,
        best_stage_place=calculate_stage_statistics(
            stage_places(official.result for official in race.results)
        ).best_place,
        general_places={
            stage.id: standings[race.entry.id].position
            for stage, standings in zip(edition.stages, after_each_stage, strict=False)
            if race.entry.id in standings
        },
    )


def current_team_race(session: Session, edition: Edition, team_id: int) -> CurrentTeamRace:
    race = team_race(session, edition, team_id)
    after_each_stage = standings_after_each_stage(session, edition)
    now = after_each_stage[-1] if after_each_stage else {}
    withdrawals = find_edition_overview(session, edition.id).withdrawals
    last_stage_places = places_on_stage(session, edition, race.after_stage)
    return CurrentTeamRace(
        race=race,
        stage_statistics=calculate_stage_statistics(
            stage_places(team_results(session, edition, team_id))
        ),
        riders=sorted(
            (
                TeamRider(
                    entry=entry,
                    withdrawal=withdrawals.get(entry.id),
                    stage_place=last_stage_places.get(entry.id),
                    place=now[entry.id].position if entry.id in now else None,
                    gap_seconds=now[entry.id].gap_seconds if entry.id in now else None,
                )
                for entry in team_entries(edition, team_id)
            ),
            key=lambda rider: (rider.place is None, rider.place),
        ),
    )


def places_on_stage(session: Session, edition: Edition, stage_number: int) -> dict[int, int]:
    return {
        result.entry_id: result.position
        for stage, data in load_official_results(session, edition)
        if stage.number == stage_number
        for result in finishers_in_order(data.results)
    }
