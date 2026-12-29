from string import ascii_uppercase

import pytest
from conftest import CurrentTime, sign_in
from factories import FOUR_HOURS, add_edition, add_entries, add_results
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.domain.types import Role, StageState
from app.models import Edition, Stage, StageResult

SCHEDULED, OFFICIAL = StageState.SCHEDULED, StageState.OFFICIAL
RIDERS = ascii_uppercase[:12]
# Longer than any stage takes at the slowest speed.
ONE_DAY = 24 * 60 * 60


@pytest.fixture
def stage(session: Session) -> Stage:
    """Stage 2 of a tour with 12 riders. Rider A won stage 1 and leads."""
    edition = add_edition(session, "Test Tour", [OFFICIAL, SCHEDULED, SCHEDULED])
    add_entries(session, edition, *RIDERS)
    finishers = [(name, FOUR_HOURS + 10 * index) for index, name in enumerate(RIDERS)]
    add_results(session, edition, 1, *finishers)
    return edition.stages[1]


def start(browser: TestClient, stage: Stage) -> int:
    return browser.post(f"/api/v1/stages/{stage.id}/start").status_code


def set_clock(
    browser: TestClient, stage: Stage, *, is_running: bool, speed: int, version: int | None = None
) -> int:
    change = {
        "version": version or page_of(browser, stage)["version"],
        "is_running": is_running,
        "speed": speed,
    }
    return browser.patch(f"/api/v1/stages/{stage.id}/clock", json=change).status_code


def page_of(browser: TestClient, stage: Stage) -> dict:
    return browser.get(f"/api/v1/stages/{stage.id}").json()


def saved_results(session: Session, stage: Stage) -> int:
    return session.scalar(
        select(func.count()).select_from(StageResult).where(StageResult.stage_id == stage.id)
    )


@pytest.mark.parametrize("role", [None, *Role])
def test_ACC_1_only_a_commissaire_runs_a_stage(
    app: FastAPI, session: Session, stage: Stage, role: Role | None
) -> None:
    entry = stage.edition.entries[0]
    links = {
        Role.RIDER: {"rider_id": entry.rider_id},
        Role.TEAM_STAFF: {"team_id": entry.team_id},
    }
    browser = sign_in(app, session, role, **links.get(role, {})) if role else TestClient(app)
    expected = {None: 401, Role.COMMISSAIRE: 204}.get(role, 403)

    assert start(browser, stage) == expected
    change = {"version": 2, "is_running": False, "speed": 30}
    path = f"/api/v1/stages/{stage.id}/clock"
    assert browser.patch(path, json=change).status_code == expected


def test_LIVE_10_stage_starts_at_30(
    commissaire: TestClient, fan: TestClient, time: CurrentTime, stage: Stage
) -> None:
    assert page_of(fan, stage)["live"] is None

    assert start(commissaire, stage) == 204

    page = page_of(fan, stage)
    assert page["state"] == "live"
    assert page["live"]["clock"] == {"speed": 30, "is_running": True}
    # Everyone starts together, with rider A still in the lead overall.
    [peloton] = page["live"]["groups"]
    assert (peloton["kind"], peloton["kilometre"], len(peloton["entries"])) == ("peloton", 0, 12)
    assert page["live"]["virtual_general"][0]["entry"]["rider_name"] == "A"


def test_LIVE_10_pause_stops_the_race_and_a_new_speed_continues_it(
    commissaire: TestClient, time: CurrentTime, session: Session, stage: Stage
) -> None:
    start(commissaire, stage)
    time.pass_seconds(60)
    assert set_clock(commissaire, stage, is_running=False, speed=30) == 204

    paused = page_of(commissaire, stage)["live"]["progress"]
    time.pass_seconds(1_000)
    assert page_of(commissaire, stage)["live"]["progress"] == paused
    assert paused["kilometre"] > 0
    assert paused["kilometres_per_second"] == 0
    assert stage.clock_elapsed_seconds == 60 * 30

    set_clock(commissaire, stage, is_running=True, speed=60)
    time.pass_seconds(10)
    set_clock(commissaire, stage, is_running=False, speed=60)
    assert stage.clock_elapsed_seconds == 60 * 30 + 10 * 60
    assert page_of(commissaire, stage)["live"]["progress"]["kilometre"] > paused["kilometre"]


def test_progress_predicts_where_the_race_will_be(
    commissaire: TestClient, time: CurrentTime, stage: Stage
) -> None:
    start(commissaire, stage)
    time.pass_seconds(30)
    before = page_of(commissaire, stage)["live"]["progress"]
    time.pass_seconds(10)
    after = page_of(commissaire, stage)["live"]["progress"]

    predicted = before["kilometre"] + 10 * before["kilometres_per_second"]
    assert after["kilometre"] == pytest.approx(predicted)


@pytest.mark.parametrize("speed", [0, 5, 100])
def test_LIVE_10_other_speeds_do_not_exist(
    commissaire: TestClient, stage: Stage, speed: int
) -> None:
    start(commissaire, stage)

    assert set_clock(commissaire, stage, is_running=True, speed=speed) == 422


def test_second_commissaire_does_not_overwrite_the_first(
    app: FastAPI, session: Session, commissaire: TestClient, stage: Stage
) -> None:
    other = sign_in(app, session, Role.COMMISSAIRE)
    start(commissaire, stage)
    version = page_of(other, stage)["version"]
    set_clock(commissaire, stage, is_running=False, speed=30)

    answer = set_clock(other, stage, is_running=True, speed=60, version=version)

    assert answer == 409
    assert page_of(other, stage)["live"]["clock"] == {"speed": 30, "is_running": False}


def test_STG_1_stage_starts_only_once(commissaire: TestClient, stage: Stage) -> None:
    start(commissaire, stage)

    assert start(commissaire, stage) == 409


def test_STG_1_clock_of_a_stage_that_is_not_live_cannot_change(
    commissaire: TestClient, stage: Stage
) -> None:
    assert set_clock(commissaire, stage, is_running=True, speed=60) == 409


def test_STG_2_earlier_stages_must_be_official(
    commissaire: TestClient, session: Session, stage: Stage
) -> None:
    third = stage.edition.stages[2]
    assert page_of(commissaire, stage)["start_problem"] is None
    assert page_of(commissaire, third)["start_problem"].startswith("Every earlier stage")

    assert start(commissaire, third) == 409
    assert third.state is SCHEDULED


def test_STG_2_start_list_must_not_be_empty(commissaire: TestClient, session: Session) -> None:
    edition = add_edition(session, "No Riders", [SCHEDULED])

    assert start(commissaire, edition.stages[0]) == 409


def test_STG_2_race_must_be_published(commissaire: TestClient, session: Session) -> None:
    draft = add_edition(session, "Draft", [SCHEDULED], is_published=False)
    add_entries(session, draft, *RIDERS)

    assert start(commissaire, draft.stages[0]) == 404


def test_stage_becomes_provisional_after_the_last_rider(
    client: TestClient,
    commissaire: TestClient,
    fan: TestClient,
    time: CurrentTime,
    session: Session,
    stage: Stage,
) -> None:
    start(commissaire, stage)
    time.pass_seconds(ONE_DAY)

    # Any request is enough, even one from a guest.
    [active] = client.get("/api/v1/home").json()["active"]

    assert active["next_stage"]["state"] == "provisional"
    assert saved_results(session, stage) == len(RIDERS)
    client.get("/api/v1/home")
    assert saved_results(session, stage) == len(RIDERS)
    page = page_of(fan, stage)
    assert (page["live"], page["results"]) == (None, [])
    assert set_clock(commissaire, stage, is_running=True, speed=60) == 409


def test_LIVE_8_top_ten_after_the_finish_is_the_unofficial_result(
    client: TestClient, commissaire: TestClient, time: CurrentTime, session: Session, stage: Stage
) -> None:
    start(commissaire, stage)
    time.pass_seconds(ONE_DAY)

    [active] = client.get("/api/v1/home").json()["active"]

    saved = session.execute(
        select(StageResult.position, StageResult.entry_id, StageResult.time_seconds)
        .where(StageResult.stage_id == stage.id, StageResult.position <= 10)
        .order_by(StageResult.position)
    ).all()
    winner_seconds = saved[0].time_seconds
    assert [
        (row["position"], row["entry"]["id"], row["gap_seconds"]) for row in active["top_ten"]
    ] == [(row.position, row.entry_id, row.time_seconds - winner_seconds) for row in saved]
    assert len(saved) == 10


def test_LIVE_8_guest_sees_only_the_top_ten_of_a_live_stage(
    client: TestClient,
    commissaire: TestClient,
    fan: TestClient,
    time: CurrentTime,
    stage: Stage,
) -> None:
    start(commissaire, stage)
    time.pass_seconds(300)

    [active] = client.get("/api/v1/home").json()["active"]

    groups = page_of(fan, stage)["live"]["groups"]
    on_the_road = [entry["id"] for group in groups for entry in group["entries"]]
    assert [row["entry"]["id"] for row in active["top_ten"]] == on_the_road[:10]
    assert active["progress"]["kilometre"] > 0
    assert "live" not in active
    assert client.get(f"/api/v1/stages/{stage.id}").status_code == 401


def test_STG_4_unofficial_result_does_not_change_the_standings(
    commissaire: TestClient, fan: TestClient, time: CurrentTime, stage: Stage
) -> None:
    path = f"/api/v1/editions/{stage.edition_id}/classifications"
    before = fan.get(path).json()
    start(commissaire, stage)
    time.pass_seconds(ONE_DAY)
    assert page_of(fan, stage)["state"] == "provisional"

    assert fan.get(path).json() == before


def test_CLS_4_one_day_race_has_no_virtual_general(
    commissaire: TestClient, session: Session, time: CurrentTime
) -> None:
    edition: Edition = add_edition(session, "One Day", [SCHEDULED])
    add_entries(session, edition, *RIDERS)
    start(commissaire, edition.stages[0])
    time.pass_seconds(60)

    assert page_of(commissaire, edition.stages[0])["live"]["virtual_general"] == []
