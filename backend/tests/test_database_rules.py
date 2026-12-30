"""Rules that the database itself protects, whatever the code above it does."""

from dataclasses import dataclass
from datetime import UTC, date, datetime

import pytest
from factories import make_account
from sqlalchemy import delete, select, text, update
from sqlalchemy.exc import DBAPIError, IntegrityError
from sqlalchemy.orm import Session
from sqlalchemy.orm.exc import StaleDataError

from app.domain.types import (
    LiveEventKind,
    RaceType,
    ResultStatus,
    RiderType,
    Role,
    StageState,
    StageType,
    WaypointKind,
)
from app.models import (
    Account,
    Base,
    DecisionLog,
    Edition,
    Entry,
    Favourite,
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


@dataclass
class RaceData:
    race: Race
    edition: Edition
    stage: Stage
    team: Team
    first: Entry
    second: Entry
    commissaire: Account


def add[Row: Base](session: Session, row: Row) -> Row:
    session.add(row)
    session.flush()
    return row


@pytest.fixture
def data(session: Session) -> RaceData:
    organiser = add(session, make_account(Role.ORGANISER))
    commissaire = add(session, make_account(Role.COMMISSAIRE))
    race = add(session, Race(name="Test Tour", type=RaceType.MULTI_STAGE))
    edition = add(session, Edition(race_id=race.id, year=2026, organiser_id=organiser.id))
    stage = add(
        session,
        Stage(
            edition_id=edition.id,
            number=1,
            date=date(2026, 6, 1),
            type=StageType.FLAT,
            distance_km=140.5,
        ),
    )
    team = add(session, Team(name="Test Team", country_code="BE"))
    first, second = (
        add(
            session,
            Entry(
                edition_id=edition.id,
                rider_id=add_rider(session, team).id,
                team_id=team.id,
                bib_number=bib_number,
            ),
        )
        for bib_number in (1, 2)
    )
    return RaceData(race, edition, stage, team, first, second, commissaire)


def add_rider(session: Session, team: Team) -> Rider:
    rider = Rider(
        name="Test Rider",
        birth_date=date(2000, 1, 1),
        type=RiderType.SPRINTER,
        current_team_id=team.id,
        country_code="CZ",
    )
    return add(session, rider)


def finished(data: RaceData, entry: Entry, position: int) -> StageResult:
    return StageResult(
        stage_id=data.stage.id,
        entry_id=entry.id,
        status=ResultStatus.FINISHED,
        position=position,
        time_seconds=14_400,
    )


def reopening(data: RaceData, reason: str | None) -> DecisionLog:
    return DecisionLog(
        stage_id=data.stage.id,
        commissaire_id=data.commissaire.id,
        decided_at=datetime(2026, 6, 1, 18, 0, tzinfo=UTC),
        old_value={"state": "official"},
        new_value={"state": "provisional"},
        reason=reason,
    )


def check_all_constraints(session: Session) -> None:
    session.flush()
    # Constraints that normally wait for the end of the transaction are checked now.
    session.execute(text("SET CONSTRAINTS ALL IMMEDIATE"))


def assert_rejected_by(constraint: str, session: Session, *rows: Base) -> None:
    session.add_all(rows)
    with pytest.raises(IntegrityError) as error:
        check_all_constraints(session)
    assert error.value.orig.diag.constraint_name == constraint


def test_new_stage_is_scheduled_with_a_stopped_clock(session: Session, data: RaceData) -> None:
    session.refresh(data.stage)

    assert data.stage.state is StageState.SCHEDULED
    assert data.stage.version == 1
    assert data.stage.distance_km == 140.5
    assert data.stage.clock_elapsed_seconds == 0
    assert data.stage.clock_started_at is None


def test_RACE_1_new_edition_is_a_draft(session: Session, data: RaceData) -> None:
    session.refresh(data.edition)

    assert data.edition.is_published is False


def test_RACE_4_climb_has_a_category_from_1_to_3(session: Session, data: RaceData) -> None:
    climb = Waypoint(stage_id=data.stage.id, kind=WaypointKind.CLIMB, category=4, kilometre=80.0)

    assert_rejected_by("ck_waypoint_category", session, climb)


@pytest.mark.parametrize(
    ("kind", "category"), [(WaypointKind.CLIMB, None), (WaypointKind.SPRINT, 1)]
)
def test_RACE_4_only_a_climb_has_a_category(
    session: Session, data: RaceData, kind: WaypointKind, category: int | None
) -> None:
    waypoint = Waypoint(stage_id=data.stage.id, kind=kind, category=category, kilometre=80.0)

    assert_rejected_by("ck_waypoint_only_climb_has_category", session, waypoint)


def test_RACE_8_rider_appears_once_in_a_start_list(session: Session, data: RaceData) -> None:
    repeated = Entry(
        edition_id=data.edition.id,
        rider_id=data.first.rider_id,
        team_id=data.team.id,
        bib_number=3,
    )

    assert_rejected_by("uq_entry_edition_id_rider_id", session, repeated)


def test_RACE_8_bib_number_is_used_once(session: Session, data: RaceData) -> None:
    same_number = Entry(
        edition_id=data.edition.id,
        rider_id=add_rider(session, data.team).id,
        team_id=data.team.id,
        bib_number=data.first.bib_number,
    )

    assert_rejected_by("uq_entry_edition_id_bib_number", session, same_number)


def test_RACE_9_transfer_does_not_change_the_start_list(session: Session, data: RaceData) -> None:
    new_team = add(session, Team(name="New Team", country_code="BE"))
    rider = session.get_one(Rider, data.first.rider_id)

    rider.current_team_id = new_team.id
    session.flush()
    session.refresh(data.first)

    assert data.first.team_id == data.team.id


def test_LIVE_4_several_riders_can_be_part_of_one_event(session: Session, data: RaceData) -> None:
    event = add(
        session, LiveEvent(stage_id=data.stage.id, kind=LiveEventKind.CRASH, kilometre=98.4)
    )
    for entry in (data.first, data.second):
        add(session, LiveEventEntry(live_event_id=event.id, entry_id=entry.id))

    session.execute(delete(LiveEvent).where(LiveEvent.id == event.id))

    assert session.scalars(select(LiveEventEntry)).all() == []


def test_LIVE_10_other_speeds_are_rejected(session: Session, data: RaceData) -> None:
    data.stage.clock_speed = 20

    assert_rejected_by("ck_stage_clock_speed", session)


def test_rider_has_one_result_per_stage(session: Session, data: RaceData) -> None:
    assert_rejected_by(
        "uq_stage_result_stage_id_entry_id",
        session,
        finished(data, data.first, position=1),
        finished(data, data.first, position=2),
    )


def test_RES_4_position_is_used_once(session: Session, data: RaceData) -> None:
    assert_rejected_by(
        "uq_stage_result_stage_id_position",
        session,
        finished(data, data.first, position=1),
        finished(data, data.second, position=1),
    )


def test_COR_1_two_riders_can_swap_positions(session: Session, data: RaceData) -> None:
    winner = add(session, finished(data, data.first, position=1))
    runner_up = add(session, finished(data, data.second, position=2))

    winner.position, runner_up.position = 2, 1
    check_all_constraints(session)
    session.refresh(winner)
    session.refresh(runner_up)

    assert (winner.position, runner_up.position) == (2, 1)


@pytest.mark.parametrize(
    "status", [ResultStatus.DNS, ResultStatus.DNF, ResultStatus.OTL, ResultStatus.DSQ]
)
def test_only_a_finished_rider_has_a_position_and_time(
    session: Session, data: RaceData, status: ResultStatus
) -> None:
    result = add(
        session, StageResult(stage_id=data.stage.id, entry_id=data.first.id, status=status)
    )
    assert (result.position, result.time_seconds) == (None, None)

    result.position = 1
    assert_rejected_by("ck_stage_result_only_finished_has_position", session)


def test_finished_rider_needs_a_time(session: Session, data: RaceData) -> None:
    result = finished(data, data.first, position=1)
    result.time_seconds = None

    assert_rejected_by("ck_stage_result_only_finished_has_time", session, result)


def test_waypoint_position_is_used_once(session: Session, data: RaceData) -> None:
    sprint = add(
        session, Waypoint(stage_id=data.stage.id, kind=WaypointKind.SPRINT, kilometre=60.0)
    )

    assert_rejected_by(
        "uq_waypoint_result_waypoint_id_position",
        session,
        WaypointResult(waypoint_id=sprint.id, entry_id=data.first.id, position=1),
        WaypointResult(waypoint_id=sprint.id, entry_id=data.second.id, position=1),
    )


def test_change_based_on_an_old_stage_version_is_rejected(session: Session, data: RaceData) -> None:
    someone_else = update(Stage).where(Stage.id == data.stage.id).values(version=2)
    session.execute(someone_else, execution_options={"synchronize_session": False})

    data.stage.state = StageState.LIVE

    with pytest.raises(StaleDataError):
        session.flush()


def test_COR_3_reason_cannot_be_blank(session: Session, data: RaceData) -> None:
    assert_rejected_by("ck_decision_log_reason", session, reopening(data, reason="  "))


def test_COR_5_confirmation_is_logged_without_a_reason(session: Session, data: RaceData) -> None:
    confirmation = reopening(data, reason=None)
    confirmation.new_value = {"state": "official"}

    add(session, confirmation)


@pytest.mark.parametrize("new_value", [{"state": "provisional"}, {"position": 2}])
def test_COR_3_other_decisions_need_a_reason(
    session: Session, data: RaceData, new_value: dict[str, object]
) -> None:
    decision = reopening(data, reason=None)
    decision.new_value = new_value

    assert_rejected_by("ck_decision_log_only_confirmation_without_reason", session, decision)


@pytest.mark.parametrize("change", [update(DecisionLog).values(reason="x"), delete(DecisionLog)])
def test_COR_5_decision_cannot_be_changed_or_deleted(
    session: Session, data: RaceData, change: object
) -> None:
    add(session, reopening(data, reason="Wrong photo finish"))

    with pytest.raises(DBAPIError, match="cannot be changed or deleted"):
        session.execute(change)


@pytest.mark.parametrize(
    ("role", "constraint"),
    [(Role.RIDER, "ck_account_rider_link"), (Role.TEAM_STAFF, "ck_account_team_link")],
)
def test_ACC_6_rider_and_team_staff_accounts_need_a_link(
    session: Session, role: Role, constraint: str
) -> None:
    assert_rejected_by(constraint, session, make_account(role))


def test_ACC_6_other_accounts_have_no_link(session: Session, data: RaceData) -> None:
    fan = make_account(Role.FAN, team_id=data.team.id)

    assert_rejected_by("ck_account_team_link", session, fan)


def test_username_is_used_once(session: Session) -> None:
    first, second = make_account(Role.FAN), make_account(Role.MEDIA)
    second.username = first.username

    assert_rejected_by("uq_account_username", session, first, second)


def test_favourite_is_saved_once(session: Session, data: RaceData) -> None:
    fan = add(session, make_account(Role.FAN))

    assert_rejected_by(
        "uq_favourite_account_id_rider_id_team_id_race_id",
        session,
        Favourite(account_id=fan.id, race_id=data.race.id),
        Favourite(account_id=fan.id, race_id=data.race.id),
    )


def test_favourite_is_one_rider_team_or_race(session: Session, data: RaceData) -> None:
    fan = add(session, make_account(Role.FAN))
    both = Favourite(account_id=fan.id, race_id=data.race.id, team_id=data.team.id)

    assert_rejected_by("ck_favourite_one_target", session, both)
