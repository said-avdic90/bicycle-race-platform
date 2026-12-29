from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import date, timedelta

from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.domain.simulator import take_snapshot
from app.domain.types import LiveEventKind, Role, StageState, WaypointKind
from app.models import (
    Account,
    Base,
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
from app.services.demo_users import DEMO_PASSWORD
from app.services.passwords import hash_password
from app.services.simulation import save_results, write_stage_script

BIB_NUMBERS_PER_TEAM = 10


@dataclass(frozen=True)
class People:
    teams: Sequence[Team]
    # The riders of each team, in the same order as the teams.
    squads: Sequence[Sequence[Rider]]
    accounts: Mapping[str, Account]

    @property
    def riders(self) -> dict[str, Rider]:
        return {rider.name: rider for squad in self.squads for rider in squad}


def create_demo_data(session: Session, today: date) -> bool:
    """Create everything at once, or nothing if there are already users (DEMO-2)."""
    if session.scalar(select(Account.id).limit(1)):
        return False

    restart_ids(session)
    everyone = create_people(session, tour_year=first_day(RACES[0], today).year)
    for race in RACES:
        create_race(session, race, everyone, today)
    save_favourites(session, everyone)
    session.commit()
    return True


def restart_ids(session: Session) -> None:
    """The simulator uses ids, so a failed first start must not lead to other results."""
    for table in Base.metadata.sorted_tables:
        if "id" in table.columns:
            session.execute(text(f'ALTER SEQUENCE "{table.name}_id_seq" RESTART'))


def create_people(session: Session, tour_year: int) -> People:
    teams = [Team(name=team.name) for team in people.TEAMS]
    session.add_all(teams)
    session.flush()

    squads = [
        [
            Rider(
                name=rider.name,
                birth_date=birth_date(rider, tour_year),
                type=rider.type,
                current_team_id=team.id,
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


def create_race(session: Session, demo_race: DemoRace, everyone: People, today: date) -> None:
    start = first_day(demo_race, today)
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


def first_day(demo_race: DemoRace, today: date) -> date:
    return today + timedelta(days=demo_race.starts_in_days)


def create_start_list(
    session: Session, edition: Edition, everyone: People, team_count: int
) -> None:
    squads = list(zip(everyone.teams, everyone.squads, strict=True))[:team_count]
    for team_index, (team, squad) in enumerate(squads):
        for number, rider in enumerate(squad, start=1):
            session.add(
                Entry(
                    edition_id=edition.id,
                    rider_id=rider.id,
                    team_id=team.id,
                    bib_number=team_index * BIB_NUMBERS_PER_TEAM + number,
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
    """Let the simulator ride the whole stage and make its result official."""
    abandons = record_events(session, stage, demo_stage)
    script = write_stage_script(session, stage)
    last_finish = max(
        track[-1] for entry_id, track in script.passing_seconds.items() if entry_id not in abandons
    )
    save_results(session, stage, take_snapshot(script, last_finish, abandons), abandons)
    stage.clock_elapsed_seconds = last_finish
    stage.state = StageState.OFFICIAL
    session.flush()


def record_events(session: Session, stage: Stage, demo_stage: DemoStage) -> dict[int, float]:
    """Save the live events and return where each rider abandoned."""
    rows = session.execute(
        select(Rider.name, Entry.id)
        .join(Entry, Entry.rider_id == Rider.id)
        .where(Entry.edition_id == stage.edition_id)
    )
    entry_ids = {name: entry_id for name, entry_id in rows}
    abandons: dict[int, float] = {}
    for demo_event in demo_stage.events:
        event = LiveEvent(
            stage_id=stage.id,
            kind=demo_event.kind,
            kilometre=demo_event.kilometre,
            note=demo_event.note,
        )
        session.add(event)
        session.flush()
        for name in demo_event.riders:
            session.add(LiveEventEntry(live_event_id=event.id, entry_id=entry_ids[name]))
            if demo_event.kind is LiveEventKind.ABANDON:
                abandons[entry_ids[name]] = demo_event.kilometre
    return abandons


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
