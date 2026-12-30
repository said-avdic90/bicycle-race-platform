from collections import Counter
from datetime import UTC, date, datetime, timedelta

import pytest
from conftest import CurrentTime
from fastapi import FastAPI
from fastapi.testclient import TestClient
from live_helpers import ONE_DAY, page_of
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.domain.classifications import (
    Classifications,
    EditionData,
    EntryData,
    StageData,
    WaypointData,
    calculate_classifications,
)
from app.domain.live_race import kilometres_reached
from app.domain.simulator import take_snapshot
from app.domain.stage_results import StageResultData, check_finish_order
from app.domain.types import LiveEventKind, RaceType, ResultStatus, RiderType, Role, StageState
from app.models import (
    Account,
    Base,
    Country,
    DecisionLog,
    Edition,
    Entry,
    LiveEvent,
    LiveEventEntry,
    Race,
    Rider,
    Stage,
    StageResult,
    Team,
    Waypoint,
    WaypointResult,
)
from app.seed.demo_data import create_demo_data
from app.services import stage_control
from app.services.demo_users import DEMO_PASSWORD
from app.services.simulation import find_starters, write_stage_script

TODAY = date(2026, 6, 16)
NOW = datetime(2026, 6, 16, 12, 0, tzinfo=UTC)
OFFICIAL, SCHEDULED, LIVE = StageState.OFFICIAL, StageState.SCHEDULED, StageState.LIVE


@pytest.fixture
def demo(session: Session) -> Session:
    assert create_demo_data(session, NOW)
    return session


def edition_of(session: Session, race_name: str) -> Edition:
    return session.scalars(
        select(Edition).join(Race, Race.id == Edition.race_id).where(Race.name == race_name)
    ).one()


def saved_stage(session: Session, stage: Stage) -> StageData:
    results = session.scalars(select(StageResult).where(StageResult.stage_id == stage.id))
    waypoints = session.scalars(select(Waypoint).where(Waypoint.stage_id == stage.id))
    return StageData(
        results=tuple(
            StageResultData(row.entry_id, row.status, row.position, row.time_seconds)
            for row in results
        ),
        waypoints=tuple(
            WaypointData(
                waypoint.kind,
                waypoint.category,
                tuple(
                    session.scalars(
                        select(WaypointResult.entry_id)
                        .where(WaypointResult.waypoint_id == waypoint.id)
                        .order_by(WaypointResult.position)
                    )
                ),
            )
            for waypoint in waypoints
        ),
    )


def simulated_stage(session: Session, stage: Stage) -> StageData:
    """How a stage ends if nobody abandons."""
    script = write_stage_script(session, stage)
    snapshot = take_snapshot(script, 24 * 60 * 60, abandons={})
    assert len(snapshot.results) == len(script.passing_seconds)
    return StageData(
        results=snapshot.results,
        waypoints=tuple(
            WaypointData(waypoint.kind, waypoint.category, snapshot.waypoint_orders[waypoint.id])
            for waypoint in script.waypoints
        ),
    )


def standings(session: Session, edition: Edition, stages: list[StageData]) -> Classifications:
    entries = session.execute(
        select(Entry.id, Entry.team_id, Rider.birth_date)
        .join(Rider, Rider.id == Entry.rider_id)
        .where(Entry.edition_id == edition.id)
    )
    classifications = calculate_classifications(
        EditionData(
            race_type=RaceType.MULTI_STAGE,
            year=edition.year,
            entries=tuple(EntryData(row[0], row[1], row[2].year) for row in entries),
            stages=tuple(stages),
        )
    )
    assert classifications
    return classifications


def tour_standings(session: Session) -> Classifications:
    """After the four official stages."""
    tour = edition_of(session, "Tour of the Rivers")
    return standings(session, tour, [saved_stage(session, stage) for stage in tour.stages[:4]])


def rider_of(session: Session, entry_id: int) -> Rider:
    return session.scalars(select(Rider).join(Entry).where(Entry.id == entry_id)).one()


def row_counts(session: Session) -> dict[str, int]:
    return {
        table.name: session.scalar(select(func.count()).select_from(table)) or 0
        for table in Base.metadata.sorted_tables
    }


def test_DEMO_1_users_teams_and_riders(demo: Session) -> None:
    assert Counter(demo.scalars(select(Account.role))) == {
        Role.ORGANISER: 2,
        Role.COMMISSAIRE: 2,
        Role.RIDER: 10,
        Role.TEAM_STAFF: 2,
        Role.MEDIA: 1,
        Role.FAN: 1,
    }
    riders_by_team = Counter(demo.scalars(select(Rider.current_team_id)))
    assert list(riders_by_team.values()) == [8] * 8
    assert row_counts(demo)["favourite"] == 3


def test_DEMO_7_every_country_has_riders_and_a_team(demo: Session) -> None:
    countries = set(demo.scalars(select(Country.code)))

    assert countries == {"BE", "CZ", "ES", "GB", "IT", "SE"}
    assert set(demo.scalars(select(Rider.country_code))) == countries
    assert set(demo.scalars(select(Team.country_code))) == countries


def test_DEMO_1_rider_and_staff_accounts_belong_to_the_same_two_teams(demo: Session) -> None:
    riders = demo.scalars(select(Rider).join(Account, Account.rider_id == Rider.id)).all()
    staff_teams = set(demo.scalars(select(Team.id).join(Account, Account.team_id == Team.id)))

    assert Counter(rider.current_team_id for rider in riders) == {1: 2, 2: 8}
    assert staff_teams == {1, 2}


@pytest.mark.parametrize(
    ("race_name", "first_day", "is_published", "states"),
    [
        ("Tour of the Rivers", date(2026, 6, 12), True, [OFFICIAL] * 4 + [LIVE, SCHEDULED]),
        ("Hill Classic", date(2026, 5, 26), True, [OFFICIAL]),
        ("Coast Classic", date(2026, 6, 30), True, [SCHEDULED]),
        ("Tour of the Lakes", date(2026, 8, 15), False, [SCHEDULED] * 4),
    ],
)
def test_DEMO_1_races(
    demo: Session, race_name: str, first_day: date, is_published: bool, states: list[StageState]
) -> None:
    edition = edition_of(demo, race_name)

    assert edition.stages[0].date == first_day
    assert edition.is_published is is_published
    assert [stage.state for stage in edition.stages] == states


def test_DEMO_5_stage_5_is_on_the_day_of_the_first_start(demo: Session) -> None:
    assert edition_of(demo, "Tour of the Rivers").stages[4].date == TODAY


def test_DEMO_2_second_run_changes_nothing(demo: Session) -> None:
    before = row_counts(demo)

    assert not create_demo_data(demo, NOW + timedelta(days=1))

    assert row_counts(demo) == before
    assert edition_of(demo, "Tour of the Rivers").stages[4].date == TODAY


def test_DEMO_3_every_demo_user_can_sign_in(demo: Session, client: TestClient) -> None:
    users = client.get("/api/v1/demo-users").json()

    assert len({user["username"] for user in users}) == 18
    for user in users:
        credentials = {"username": user["username"], "password": user["password"]}
        assert client.post("/api/v1/session", json=credentials).status_code == 204
        account = client.get("/api/v1/session").json()["account"]
        assert (account["name"], account["role"]) == (user["name"], user["role"])


def test_home_page_shows_the_tour_and_the_upcoming_race(
    demo: Session, client: TestClient, time: CurrentTime
) -> None:
    time.now = NOW
    home = client.get("/api/v1/home").json()

    assert [edition["name"] for edition in home["active"]] == ["Tour of the Rivers"]
    assert home["active"][0]["next_stage"]["number"] == 5
    assert [edition["name"] for edition in home["upcoming"]] == ["Coast Classic"]


def test_official_results_follow_the_rules(demo: Session) -> None:
    official = demo.scalars(select(Stage).where(Stage.state == OFFICIAL)).all()

    assert len(official) == 5
    for stage in official:
        results = saved_stage(demo, stage).results
        check_finish_order(results)
        # Nobody is missing, and nobody rides after leaving the race (RES-8).
        starters = {starter.entry_id for starter in find_starters(demo, stage)}
        assert {result.entry_id for result in results} == starters


def test_COR_5_every_official_result_was_confirmed_by_a_commissaire(demo: Session) -> None:
    official = demo.scalars(select(Stage).where(Stage.state == OFFICIAL)).all()
    decisions = demo.scalars(select(DecisionLog)).all()

    assert {decision.stage_id for decision in decisions} == {stage.id for stage in official}
    assert len(decisions) == len(official)
    assert {decision.commissaire.role for decision in decisions} == {Role.COMMISSAIRE}


def test_LIVE_6_riders_without_a_finish_have_an_abandon_event(demo: Session) -> None:
    abandoned = demo.execute(
        select(LiveEvent.stage_id, LiveEventEntry.entry_id)
        .join(LiveEventEntry, LiveEventEntry.live_event_id == LiveEvent.id)
        .where(LiveEvent.kind == LiveEventKind.ABANDON)
    )
    did_not_finish = demo.execute(
        select(StageResult.stage_id, StageResult.entry_id).where(
            StageResult.status == ResultStatus.DNF
        )
    )

    assert set(abandoned.all()) == set(did_not_finish.all())
    assert row_counts(demo)["live_event"] == 10


def test_RACE_4_waypoints_lie_between_start_and_finish(demo: Session) -> None:
    rows = demo.execute(
        select(Waypoint.kilometre, Stage.distance_km).join(Stage, Stage.id == Waypoint.stage_id)
    )

    assert all(0 < kilometre < distance_km for kilometre, distance_km in rows)


def test_rider_accounts_differ(demo: Session) -> None:
    after_four = tour_standings(demo)
    with_account = set(demo.scalars(select(Account.rider_id).where(Account.role == Role.RIDER)))
    left_the_race = demo.scalars(
        select(Entry.rider_id)
        .join(StageResult, StageResult.entry_id == Entry.id)
        .join(Stage, Stage.id == StageResult.stage_id)
        .where(Stage.edition_id == edition_of(demo, "Tour of the Rivers").id)
        .where(StageResult.status == ResultStatus.DNF)
    ).all()

    assert rider_of(demo, after_four.general[0].entry_id).id in with_account
    assert rider_of(demo, after_four.youth[0].entry_id).id in with_account
    assert len(left_the_race) == 4
    assert len(with_account & set(left_the_race)) == 1
    types = set(demo.scalars(select(Rider.type).where(Rider.id.in_(with_account))))
    assert types == set(RiderType)


def test_tour_is_close_and_stage_5_changes_the_leader(demo: Session) -> None:
    tour = edition_of(demo, "Tour of the Rivers")
    official = [saved_stage(demo, stage) for stage in tour.stages[:4]]
    before = standings(demo, tour, official).general
    after = standings(demo, tour, [*official, simulated_stage(demo, tour.stages[4])]).general

    assert 0 < before[1].gap_seconds <= 30
    assert after[0].entry_id != before[0].entry_id
    assert 0 < after[1].gap_seconds <= 30


def test_results_do_not_depend_on_earlier_attempts(session: Session) -> None:
    # A failed start uses up ids, and the simulator depends on them.
    for table in ("rider", "stage", "entry"):
        session.execute(text(f"SELECT nextval('{table}_id_seq') FROM generate_series(1, 5)"))
    create_demo_data(session, NOW)

    leader = rider_of(session, tour_standings(session).general[0].entry_id)
    assert (leader.id, leader.name) == (12, "Luca Montefalco")


@pytest.mark.parametrize("today", [date(2026, 12, 29), date(2027, 1, 2), date(2028, 2, 29)])
def test_demo_data_can_be_created_on_any_day(session: Session, today: date) -> None:
    assert create_demo_data(session, datetime.combine(today, NOW.timetz()))

    youth = tour_standings(session).youth
    assert rider_of(session, youth[0].entry_id).name == "Emil Strandvik"
    assert len(youth) == 16


def every_row(session: Session) -> dict[str, list[tuple]]:
    """The whole database, without what is different on every start by design."""
    left_out = {"account.password_hash"}
    return {
        table.name: sorted(
            session.execute(
                select(*(column for column in table.columns if str(column) not in left_out))
            ).all(),
            key=str,
        )
        for table in Base.metadata.sorted_tables
        if table.name != "session"
    }


@pytest.fixture
def visitor(demo: Session, app: FastAPI, time: CurrentTime) -> TestClient:
    """Someone who has signed in as a demo commissaire on the day of the first start."""
    time.now = NOW
    return demo_browser(app, "ingrid.sommer")


def demo_browser(app: FastAPI, username: str) -> TestClient:
    browser = TestClient(app)
    credentials = {"username": username, "password": DEMO_PASSWORD}
    assert browser.post("/api/v1/session", json=credentials).status_code == 204
    return browser


def test_DEMO_5_stage_5_is_live_with_events_at_the_first_start(
    demo: Session, visitor: TestClient
) -> None:
    page = page_of(visitor, edition_of(demo, "Tour of the Rivers").stages[4])

    assert page["state"] == "live"
    assert page["live"]["clock"] == {"speed": 10, "is_running": True}
    assert [event["kind"] for event in page["events"]] == ["note", "crash", "attack"]


def test_DEMO_5_stage_5_stays_live_for_a_quarter_of_an_hour(
    demo: Session, visitor: TestClient, time: CurrentTime
) -> None:
    stage = edition_of(demo, "Tour of the Rivers").stages[4]

    time.pass_seconds(15 * 60)
    assert page_of(visitor, stage)["state"] == "live"

    time.pass_seconds(5 * 60)
    assert page_of(visitor, stage)["state"] == "provisional"


def test_LIVE_3_events_of_stage_5_match_the_race(demo: Session) -> None:
    stage = edition_of(demo, "Tour of the Rivers").stages[4]
    snapshot = take_snapshot(write_stage_script(demo, stage), stage.clock_elapsed_seconds, {})
    reached = kilometres_reached(snapshot.groups, {})

    for event in stage.events:
        riders = {entry.entry_id for entry in event.entries}
        # Without riders, an event can be as far as the first one on the road.
        assert event.kilometre <= min(
            (reached[entry_id] for entry_id in riders), default=max(reached.values())
        )
        if event.kind is LiveEventKind.ATTACK:
            assert riders == set(snapshot.groups[0].entry_ids)


def test_DEMO_6_reset_brings_back_the_first_start(
    demo: Session, app: FastAPI, visitor: TestClient, time: CurrentTime
) -> None:
    first_start = every_row(demo)
    stage = edition_of(demo, "Tour of the Rivers").stages[4]
    time.pass_seconds(ONE_DAY)
    assert page_of(visitor, stage)["state"] == "provisional"
    organiser, fan = demo_browser(app, "stefan.kolbe"), demo_browser(app, "sam.ellery")
    race = {"name": "New Race", "type": "one_day"}
    assert organiser.post("/api/v1/editions", json=race).status_code == 201
    assert fan.put("/api/v1/me/favourites/rider/1").status_code == 204
    assert every_row(demo) != first_start

    time.pass_seconds(-ONE_DAY)
    assert visitor.post("/api/v1/demo-data/reset").status_code == 204

    assert every_row(demo) == first_start


def test_DEMO_6_everyone_stays_signed_in(app: FastAPI, visitor: TestClient) -> None:
    fan = demo_browser(app, "sam.ellery")

    assert visitor.post("/api/v1/demo-data/reset").status_code == 204

    names = [browser.get("/api/v1/session").json()["account"]["name"] for browser in (visitor, fan)]
    assert names == ["Ingrid Sommer", "Sam Ellery"]


def test_DEMO_6_guest_cannot_reset(demo: Session, client: TestClient) -> None:
    before = every_row(demo)

    assert client.post("/api/v1/demo-data/reset").status_code == 401
    assert every_row(demo) == before


def test_DEMO_5_dates_and_stage_5_count_from_the_reset(
    demo: Session, visitor: TestClient, time: CurrentTime
) -> None:
    time.pass_seconds(3 * ONE_DAY)

    assert visitor.post("/api/v1/demo-data/reset").status_code == 204

    stage = edition_of(demo, "Tour of the Rivers").stages[4]
    assert stage.date == TODAY + timedelta(days=3)
    assert page_of(visitor, stage)["state"] == "live"


def test_DEMO_6_change_that_meets_a_reset_is_refused(
    demo: Session, visitor: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    stage = edition_of(demo, "Coast Classic").stages[0]

    def replace_the_stage(*_: object) -> None:
        # Plain SQL, so the session that the request shares with this test does not notice.
        demo.execute(text(f"UPDATE stage SET version = version + 1 WHERE id = {stage.id}"))

    monkeypatch.setattr(stage_control, "find_start_problem", replace_the_stage)

    response = visitor.post(f"/api/v1/stages/{stage.id}/start")

    assert response.status_code == 409
    assert "Someone else has just changed this" in response.json()["detail"]
