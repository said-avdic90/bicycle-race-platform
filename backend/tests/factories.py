from datetime import date, timedelta
from itertools import count

from sqlalchemy.orm import Session

from app.domain.types import RaceType, ResultStatus, RiderType, Role, StageState, StageType
from app.models import Account, Edition, Entry, Race, Rider, Stage, StageResult, Team
from app.services.passwords import hash_password

PASSWORD = "a-test-password"
FOUR_HOURS = 4 * 60 * 60
# Hashing is slow on purpose, so all test accounts share one hash.
PASSWORD_HASH = hash_password(PASSWORD)
numbers = count(1)


def make_account(
    role: Role, name: str = "Test Account", rider_id: int | None = None, team_id: int | None = None
) -> Account:
    return Account(
        name=name,
        role=role,
        username=f"user-{next(numbers)}",
        password_hash=PASSWORD_HASH,
        rider_id=rider_id,
        team_id=team_id,
    )


def add_edition(
    session: Session,
    name: str,
    states: list[StageState],
    start: date = date(2026, 6, 12),
    is_published: bool = True,
) -> Edition:
    organiser = make_account(Role.ORGANISER)
    race = Race(name=name, type=RaceType.ONE_DAY if len(states) == 1 else RaceType.MULTI_STAGE)
    session.add_all([organiser, race])
    session.flush()
    edition = Edition(
        race_id=race.id, year=2026, organiser_id=organiser.id, is_published=is_published
    )
    session.add(edition)
    session.flush()
    # Added from the last to the first, because the order must come from the stage number.
    for number, state in reversed(list(enumerate(states, start=1))):
        session.add(
            Stage(
                edition_id=edition.id,
                number=number,
                date=start + timedelta(days=number - 1),
                type=StageType.HILLY,
                distance_km=150.5,
                state=state,
            )
        )
        session.flush()
    session.expire_all()
    return edition


def add_entries(session: Session, edition: Edition, *names: str, team: str = "Test Team") -> None:
    """Add riders of one team to the start list."""
    new_team = Team(name=team, country_code="BE")
    session.add(new_team)
    session.flush()
    for name in names:
        rider = Rider(
            name=name,
            birth_date=date(1996, 1, 1),
            type=RiderType.CLIMBER,
            current_team_id=new_team.id,
            country_code="CZ",
        )
        session.add(rider)
        session.flush()
        add_entry(session, edition, rider)


def add_entry(session: Session, edition: Edition, rider: Rider) -> None:
    """Add an existing rider to the start list with their current team."""
    session.add(
        Entry(
            edition_id=edition.id,
            rider_id=rider.id,
            team_id=rider.current_team_id,
            bib_number=rider.id,
        )
    )
    session.flush()
    session.expire_all()


def entry_id(edition: Edition, name: str) -> int:
    return next(entry.id for entry in edition.entries if entry.rider.name == name)


def add_results(
    session: Session,
    edition: Edition,
    stage_number: int,
    *finishers: tuple[str, int],
    dnf: str = "",
) -> None:
    """Add finishers from first to last with their times in seconds, and a rider who left."""
    stage = edition.stages[stage_number - 1]
    for position, (name, time_seconds) in enumerate(finishers, start=1):
        session.add(
            StageResult(
                stage_id=stage.id,
                entry_id=entry_id(edition, name),
                status=ResultStatus.FINISHED,
                position=position,
                time_seconds=time_seconds,
            )
        )
    if dnf:
        session.add(
            StageResult(stage_id=stage.id, entry_id=entry_id(edition, dnf), status=ResultStatus.DNF)
        )
    session.flush()
    session.expire_all()
