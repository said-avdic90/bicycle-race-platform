from collections.abc import Collection, Mapping, Sequence
from dataclasses import dataclass

from sqlalchemy import delete, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import InstrumentedAttribute, Session, joinedload, selectinload

from app.domain.types import FavouriteKind
from app.models import Edition, Entry, Favourite, Rider, Team
from app.services.editions import (
    Withdrawal,
    choose_current_edition,
    find_edition_overview,
    find_editions_with,
)
from app.services.errors import NotFoundError
from app.services.standings import RacePlaces, find_race_places

COLUMNS: dict[FavouriteKind, InstrumentedAttribute[int | None]] = {
    FavouriteKind.RIDER: Favourite.rider_id,
    FavouriteKind.TEAM: Favourite.team_id,
    FavouriteKind.RACE: Favourite.race_id,
}


@dataclass(frozen=True)
class Standing:
    """How a rider or a team is doing in one race."""

    edition: Edition
    after_stage: int
    place: int | None
    # Empty for a team, and for a rider who is still in the race.
    withdrawal: Withdrawal | None = None


@dataclass(frozen=True)
class FavouriteRider:
    rider: Rider
    team: Team | None
    # Empty for a rider who is not in any race.
    standing: Standing | None


@dataclass(frozen=True)
class FavouriteTeam:
    team: Team
    standing: Standing | None


@dataclass(frozen=True)
class Favourites:
    """What a fan has saved, by name, in the race to show first (ACC-8)."""

    riders: Sequence[FavouriteRider]
    teams: Sequence[FavouriteTeam]
    races: Sequence[Edition]


@dataclass(frozen=True)
class RaceState:
    places: RacePlaces
    withdrawals: Mapping[int, Withdrawal]


def save_favourite(
    session: Session, account_id: int, kind: FavouriteKind, favourite_id: int
) -> None:
    """Saving the same favourite again changes nothing."""
    check_target(session, kind, favourite_id)
    favourite = {"account_id": account_id, COLUMNS[kind].key: favourite_id}
    session.execute(insert(Favourite).values(favourite).on_conflict_do_nothing())
    session.commit()


def remove_favourite(
    session: Session, account_id: int, kind: FavouriteKind, favourite_id: int
) -> None:
    session.execute(
        delete(Favourite).where(Favourite.account_id == account_id, COLUMNS[kind] == favourite_id)
    )
    session.commit()


def check_target(session: Session, kind: FavouriteKind, target_id: int) -> None:
    """A race that is only a draft does not exist for a fan (RACE-1)."""
    targets = {
        FavouriteKind.RIDER: select(Rider.id).where(Rider.id == target_id),
        FavouriteKind.TEAM: select(Team.id).where(Team.id == target_id),
        FavouriteKind.RACE: select(Edition.race_id).where(
            Edition.race_id == target_id, Edition.is_published
        ),
    }
    if session.scalar(targets[kind].limit(1)) is None:
        raise NotFoundError(f"This {kind} does not exist.")


def find_favourites(session: Session, account_id: int) -> Favourites:
    saved = session.scalars(select(Favourite).where(Favourite.account_id == account_id)).all()
    rider_ids = {favourite.rider_id for favourite in saved}
    team_ids = {favourite.team_id for favourite in saved}
    riders = session.scalars(
        select(Rider).where(Rider.id.in_(rider_ids)).order_by(Rider.name)
    ).all()
    teams = session.scalars(select(Team).where(Team.id.in_(team_ids)).order_by(Team.name)).all()

    editions = find_editions_with(
        session, Entry.rider_id.in_(rider_ids) | Entry.team_id.in_(team_ids)
    )
    rider_races = {rider.id: current_race_of_rider(editions, rider.id) for rider in riders}
    team_races = {team.id: current_race_of_team(editions, team.id) for team in teams}
    # Read once for each race, however many favourites ride in it.
    states = {
        edition.id: read_state(session, edition)
        for edition in {*rider_races.values(), *team_races.values()}
        if edition
    }
    return Favourites(
        riders=[
            FavouriteRider(
                rider=rider,
                team=session.get(Team, rider.current_team_id) if rider.current_team_id else None,
                standing=rider_standing(rider.id, rider_races[rider.id], states),
            )
            for rider in riders
        ],
        teams=[
            FavouriteTeam(
                team=team,
                standing=team_standing(team.id, team_races[team.id], states),
            )
            for team in teams
        ],
        races=favourite_races(session, {favourite.race_id for favourite in saved}),
    )


def current_race_of_rider(editions: Sequence[Edition], rider_id: int) -> Edition | None:
    return choose_current_edition(
        [
            edition
            for edition in editions
            if any(entry.rider_id == rider_id for entry in edition.entries)
        ]
    )


def current_race_of_team(editions: Sequence[Edition], team_id: int) -> Edition | None:
    return choose_current_edition(
        [
            edition
            for edition in editions
            if any(entry.team_id == team_id for entry in edition.entries)
        ]
    )


def read_state(session: Session, edition: Edition) -> RaceState:
    return RaceState(
        places=find_race_places(session, edition),
        withdrawals=find_edition_overview(session, edition.id).withdrawals,
    )


def rider_standing(
    rider_id: int, edition: Edition | None, states: Mapping[int, RaceState]
) -> Standing | None:
    if edition is None:
        return None
    state = states[edition.id]
    entry = next(entry for entry in edition.entries if entry.rider_id == rider_id)
    return Standing(
        edition=edition,
        after_stage=state.places.after_stage,
        place=state.places.riders.get(entry.id),
        withdrawal=state.withdrawals.get(entry.id),
    )


def team_standing(
    team_id: int, edition: Edition | None, states: Mapping[int, RaceState]
) -> Standing | None:
    if edition is None:
        return None
    state = states[edition.id]
    return Standing(
        edition=edition,
        after_stage=state.places.after_stage,
        place=state.places.teams.get(team_id),
    )


def favourite_races(session: Session, race_ids: Collection[int | None]) -> list[Edition]:
    editions = session.scalars(
        select(Edition)
        .where(Edition.is_published, Edition.race_id.in_(race_ids))
        .options(joinedload(Edition.race), selectinload(Edition.stages))
    )
    by_race: dict[int, list[Edition]] = {}
    for edition in sorted(editions, key=lambda edition: edition.stages[0].date, reverse=True):
        by_race.setdefault(edition.race_id, []).append(edition)
    current = [choose_current_edition(editions) for editions in by_race.values()]
    return sorted(current, key=lambda edition: edition.race.name)
