"""Who starts in a race. The organiser can change it until the first stage starts (RACE-5)."""

from collections.abc import Mapping, Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.bib_numbers import next_bib_number
from app.models import Edition, Entry, Rider, Team
from app.services.errors import ConflictError, NotFoundError
from app.services.race_setup import lock_own_edition


def find_teams(session: Session) -> Mapping[Team, Sequence[Rider]]:
    """All teams by name, with the riders they have now."""
    teams = session.scalars(select(Team).order_by(Team.name)).all()
    riders = session.scalars(select(Rider).order_by(Rider.name)).all()
    return {team: [rider for rider in riders if rider.current_team_id == team.id] for team in teams}


def add_team(session: Session, organiser_id: int, edition_id: int, team_id: int) -> None:
    """Add all current riders of a team who are not in the start list yet (RACE-6)."""
    edition = lock_own_edition(session, organiser_id, edition_id)
    if session.get(Team, team_id) is None:
        raise NotFoundError("This team does not exist.")
    entered = {entry.rider_id for entry in edition.entries}
    riders = session.scalars(
        select(Rider).where(Rider.current_team_id == team_id).order_by(Rider.id)
    )
    new_riders = [rider for rider in riders if rider.id not in entered]
    if not new_riders:
        raise ConflictError("This team has no more riders to add.")
    enter(session, edition, team_id, new_riders)
    session.commit()


def add_rider(session: Session, organiser_id: int, edition_id: int, rider_id: int) -> None:
    edition = lock_own_edition(session, organiser_id, edition_id)
    rider = session.get(Rider, rider_id)
    if rider is None:
        raise NotFoundError("This rider does not exist.")
    if rider.current_team_id is None:
        raise ConflictError("A rider without a team cannot be added.")
    if any(entry.rider_id == rider_id for entry in edition.entries):
        raise ConflictError("This rider is already on the start list.")
    enter(session, edition, rider.current_team_id, [rider])
    session.commit()


def enter(session: Session, edition: Edition, team_id: int, riders: Sequence[Rider]) -> None:
    """Save the team with every rider, so that a later transfer changes nothing (RACE-9)."""
    team_by_number = {entry.bib_number: entry.team_id for entry in edition.entries}
    for rider in riders:
        number = next_bib_number(team_by_number, team_id)
        team_by_number[number] = team_id
        session.add(
            Entry(edition_id=edition.id, rider_id=rider.id, team_id=team_id, bib_number=number)
        )


def remove_entry(session: Session, organiser_id: int, entry_id: int) -> None:
    not_found = NotFoundError("This rider is not on the start list.")
    edition_id = session.scalar(select(Entry.edition_id).where(Entry.id == entry_id))
    if edition_id is None:
        raise not_found
    edition = lock_own_edition(session, organiser_id, edition_id)
    entry = next((entry for entry in edition.entries if entry.id == entry_id), None)
    if entry is None:
        # Another tab has removed the rider while this request waited for the lock.
        raise not_found
    session.delete(entry)
    session.commit()
