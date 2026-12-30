from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta

from sqlalchemy import Row, Table, delete, select, text
from sqlalchemy.orm import Session

from app.domain.bib_numbers import numbers_in
from app.domain.stage_clock import StageClock
from app.domain.types import ClockSpeed, Role, StageState, WaypointKind
from app.models import (
    Account,
    AccountSession,
    Base,
    Country,
    Edition,
    Entry,
    Favourite,
    LiveEvent,
    LiveEventEntry,
    Race,
    Rider,
    Stage,
    Team,
    Waypoint,
)
from app.seed import people
from app.seed.people import DemoRider
from app.seed.races import RACES, DemoRace, DemoStage
from app.services.decisions import Decision, change_state
from app.services.demo_users import DEMO_PASSWORD
from app.services.passwords import hash_password
from app.services.simulation import finish_stage
from app.services.stage_control import set_clock

# After every stage of the demo has finished.
CONFIRMATION_TIME = time(18, 0)
# As slow as a real race, so that the stage is still live when someone opens the app hours later.
LIVE_STAGE_SPEED = ClockSpeed.X1


@dataclass(frozen=True)
class People:
    teams: Sequence[Team]
    # The riders of each team, in the same order as the teams.
    squads: Sequence[Sequence[Rider]]
    accounts: Mapping[str, Account]

    @property
    def riders(self) -> dict[str, Rider]:
        return {rider.name: rider for squad in self.squads for rider in squad}


def create_demo_data(session: Session, now: datetime) -> bool:
    """Create everything at once, or nothing if there are already users (DEMO-2)."""
    if session.scalar(select(Account.id).limit(1)):
        return False

    add_everything(session, now)
    session.commit()
    return True


def reset_demo_data(session: Session, now: datetime) -> None:
    """Go back to the first start, all at once or not at all (DEMO-6)."""
    lock_everything(session)
    signed_in = session.execute(
        select(Account.username, AccountSession.token_hash, AccountSession.expires_at).join(
            AccountSession, AccountSession.account_id == Account.id
        )
    ).all()
    delete_everything(session)
    add_everything(session, now)
    keep_signed_in(session, signed_in)
    session.commit()


def lock_everything(session: Session) -> None:
    """Changes wait until the end. Pages can still be read.

    The order matters: otherwise a reset and a change could wait for each other forever.
    """
    # Nothing else writes accounts, so here only another reset has to wait.
    lock_tables(session, [Account.__table__])
    # Every change in a race starts with this lock, so those that have begun can finish.
    session.execute(select(Edition.id).with_for_update())
    lock_tables(session, Base.metadata.sorted_tables)


def lock_tables(session: Session, tables: Iterable[Table]) -> None:
    names = ", ".join(f'"{table.name}"' for table in tables)
    session.execute(text(f"LOCK TABLE {names} IN SHARE ROW EXCLUSIVE MODE"))


def delete_everything(session: Session) -> None:
    # The database never lets a single decision be deleted (COR-5), only the whole log.
    session.execute(text("TRUNCATE decision_log"))
    for table in reversed(Base.metadata.sorted_tables):
        # Countries come from the migrations and nobody can change them.
        if table is not Country.__table__:
            session.execute(delete(table))
    # The new rows get the same ids, so nothing old may stay in memory.
    session.expunge_all()


def keep_signed_in(session: Session, signed_in: Iterable[Row[tuple[str, str, datetime]]]) -> None:
    account_ids = dict(session.execute(select(Account.username, Account.id)).all())
    session.add_all(
        AccountSession(
            token_hash=token_hash, account_id=account_ids[username], expires_at=expires_at
        )
        for username, token_hash, expires_at in signed_in
    )


def add_everything(session: Session, now: datetime) -> None:
    restart_ids(session)
    everyone = create_people(session, tour_year=first_day(RACES[0], now.date()).year)
    for race in RACES:
        create_race(session, race, everyone, now)
    save_favourites(session, everyone)
    session.flush()


def restart_ids(session: Session) -> None:
    """The simulator uses ids, so the same ids always lead to the same results."""
    for table in Base.metadata.sorted_tables:
        if "id" in table.columns:
            session.execute(text(f'ALTER SEQUENCE "{table.name}_id_seq" RESTART'))


def create_people(session: Session, tour_year: int) -> People:
    teams = [Team(name=team.name, country_code=team.country) for team in people.TEAMS]
    session.add_all(teams)
    session.flush()

    squads = [
        [
            Rider(
                name=rider.name,
                birth_date=birth_date(rider, tour_year),
                type=rider.type,
                current_team_id=team.id,
                country_code=rider.country,
            )
            for rider in demo_team.riders
        ]
        for team, demo_team in zip(teams, people.TEAMS, strict=True)
    ]
    for squad in squads:
        session.add_all(squad)
    session.flush()

    accounts = create_accounts(teams, squads)
    session.add_all(accounts)
    session.flush()
    return People(teams, squads, {account.name: account for account in accounts})


def birth_date(rider: DemoRider, tour_year: int) -> date:
    # Only the year matters (CLS-6). The rest just makes the dates differ.
    return date(tour_year - rider.age, len(rider.name) % 12 + 1, rider.age % 28 + 1)


def create_accounts(teams: Sequence[Team], squads: Sequence[Sequence[Rider]]) -> list[Account]:
    # Hashing is slow on purpose, and all demo users have the same public password.
    password_hash = hash_password(DEMO_PASSWORD)

    def account(
        name: str, role: Role, rider_id: int | None = None, team_id: int | None = None
    ) -> Account:
        return Account(
            name=name,
            username=name.lower().replace(" ", "."),
            password_hash=password_hash,
            role=role,
            rider_id=rider_id,
            team_id=team_id,
        )

    return [
        *(account(name, Role.ORGANISER) for name in people.ORGANISERS),
        *(account(name, role) for name, role in people.OTHER_USERS),
        *(
            account(people.TEAM_STAFF[team.name], Role.TEAM_STAFF, team_id=team.id)
            for team in teams
            if team.name in people.TEAM_STAFF
        ),
        *(
            account(rider.name, Role.RIDER, rider_id=rider.id)
            for squad in squads
            for rider in squad
            if rider.name in people.RIDERS_WITH_ACCOUNT
        ),
    ]


def create_race(session: Session, demo_race: DemoRace, everyone: People, now: datetime) -> None:
    start = first_day(demo_race, now.date())
    race = Race(name=demo_race.name, type=demo_race.type)
    session.add(race)
    session.flush()
    edition = Edition(
        race_id=race.id,
        year=start.year,
        organiser_id=everyone.accounts[demo_race.organiser].id,
        is_published=demo_race.is_published,
    )
    session.add(edition)
    session.flush()

    create_start_list(session, edition, everyone, demo_race.team_count)
    for number, demo_stage in enumerate(demo_race.stages, start=1):
        stage = create_stage(
            session, edition, number, start + timedelta(days=number - 1), demo_stage
        )
        if number <= demo_race.official_stages:
            ride_stage(session, stage, demo_stage)
            confirm_result(session, stage, everyone)
        elif demo_stage.ridden_seconds is not None:
            clock = StageClock(demo_stage.ridden_seconds, speed=LIVE_STAGE_SPEED).start(now)
            put_on_the_road(session, stage, demo_stage, clock)


def first_day(demo_race: DemoRace, today: date) -> date:
    return today + timedelta(days=demo_race.starts_in_days)


def create_start_list(
    session: Session, edition: Edition, everyone: People, team_count: int
) -> None:
    squads = list(zip(everyone.teams, everyone.squads, strict=True))[:team_count]
    for team_index, (team, squad) in enumerate(squads):
        for number, rider in enumerate(squad):
            session.add(
                Entry(
                    edition_id=edition.id,
                    rider_id=rider.id,
                    team_id=team.id,
                    bib_number=numbers_in(team_index)[number],
                )
            )
    session.flush()


def create_stage(
    session: Session, edition: Edition, number: int, day: date, demo_stage: DemoStage
) -> Stage:
    stage = Stage(
        edition_id=edition.id,
        number=number,
        date=day,
        type=demo_stage.type,
        distance_km=demo_stage.distance_km,
    )
    session.add(stage)
    session.flush()
    session.add_all(
        Waypoint(
            stage_id=stage.id,
            kind=WaypointKind.CLIMB if waypoint.category else WaypointKind.SPRINT,
            category=waypoint.category,
            kilometre=waypoint.kilometre,
        )
        for waypoint in demo_stage.waypoints
    )
    session.flush()
    return stage


def ride_stage(session: Session, stage: Stage, demo_stage: DemoStage) -> None:
    """Let the simulator ride the whole stage."""
    record_events(session, stage, demo_stage)
    finish_stage(session, stage)
    stage.state = StageState.PROVISIONAL
    session.flush()


def put_on_the_road(
    session: Session, stage: Stage, demo_stage: DemoStage, clock: StageClock
) -> None:
    """Make the stage live, as if it had started a while ago."""
    record_events(session, stage, demo_stage)
    set_clock(stage, clock)
    stage.state = StageState.LIVE
    session.flush()


def confirm_result(session: Session, stage: Stage, everyone: People) -> None:
    commissaire = next(
        account for account in everyone.accounts.values() if account.role is Role.COMMISSAIRE
    )
    evening = datetime.combine(stage.date, CONFIRMATION_TIME, UTC)
    decision = Decision(commissaire.id, evening, stage.version)
    change_state(session, stage, StageState.OFFICIAL, decision)
    session.flush()


def record_events(session: Session, stage: Stage, demo_stage: DemoStage) -> None:
    rows = session.execute(
        select(Rider.name, Entry.id)
        .join(Entry, Entry.rider_id == Rider.id)
        .where(Entry.edition_id == stage.edition_id)
    )
    entry_ids = {name: entry_id for name, entry_id in rows}
    session.add_all(
        LiveEvent(
            stage_id=stage.id,
            kind=demo_event.kind,
            kilometre=demo_event.kilometre,
            note=demo_event.note,
            entries=[LiveEventEntry(entry_id=entry_ids[name]) for name in demo_event.riders],
        )
        for demo_event in demo_stage.events
    )
    session.flush()


def save_favourites(session: Session, everyone: People) -> None:
    fan = next(account for account in everyone.accounts.values() if account.role is Role.FAN)
    team = next(team for team in everyone.teams if team.name == people.FAVOURITE_TEAM)
    race_id = session.scalars(select(Race.id).where(Race.name == people.FAVOURITE_RACE)).one()
    session.add_all(
        [
            Favourite(account_id=fan.id, rider_id=everyone.riders[people.FAVOURITE_RIDER].id),
            Favourite(account_id=fan.id, team_id=team.id),
            Favourite(account_id=fan.id, race_id=race_id),
        ]
    )
