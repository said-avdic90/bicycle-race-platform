from typing import Any

import pytest
from conftest import CurrentTime, sign_in
from factories import entry_id
from fastapi import FastAPI
from fastapi.testclient import TestClient
from live_helpers import ONE_DAY, RIDERS, page_of, set_clock, start
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.types import ResultStatus, Role, StageState, WaypointKind
from app.models import Stage, StageResult, Waypoint, WaypointResult
from app.services.live_stage import find_live_race

CLIMB_KM = 75.0


@pytest.fixture
def live(commissaire: TestClient, time: CurrentTime, session: Session, stage: Stage) -> TestClient:
    """The commissaire of a paused stage with a climb behind the riders and several groups."""
    session.add(
        Waypoint(stage_id=stage.id, kind=WaypointKind.CLIMB, category=1, kilometre=CLIMB_KM)
    )
    session.flush()
    session.expire_all()
    start(commissaire, stage)
    time.pass_seconds(240)
    while page_of(commissaire, stage)["live"]["groups"][-1]["kilometre"] < 100:
        time.pass_seconds(20)
    set_clock(commissaire, stage, is_running=False, speed=60)
    assert len(groups_of(commissaire, stage)) > 1
    return commissaire


def groups_of(browser: TestClient, stage: Stage) -> list[dict]:
    return page_of(browser, stage)["live"]["groups"]


def riders_on_the_road(browser: TestClient, stage: Stage) -> list[int]:
    return [entry["id"] for group in groups_of(browser, stage) for entry in group["entries"]]


def event(
    kind: str, *entry_ids: int, kilometre: float | None = None, note: str | None = None
) -> dict[str, Any]:
    return {"kind": kind, "entry_ids": entry_ids, "kilometre": kilometre, "note": note}


def add(browser: TestClient, stage: Stage, new_event: dict[str, Any]) -> int:
    return browser.post(f"/api/v1/stages/{stage.id}/events", json=new_event).status_code


def change(browser: TestClient, saved: dict, changed: dict[str, Any]) -> int:
    body = changed | {"version": saved["version"]}
    return browser.patch(f"/api/v1/events/{saved['id']}", json=body).status_code


def delete(browser: TestClient, saved: dict) -> int:
    path = f"/api/v1/events/{saved['id']}?version={saved['version']}"
    return browser.delete(path).status_code


def finish(browser: TestClient, time: CurrentTime, stage: Stage) -> None:
    if page_of(browser, stage)["state"] == "live":
        set_clock(browser, stage, is_running=True, speed=60)
        time.pass_seconds(ONE_DAY)
    assert page_of(browser, stage)["state"] == "provisional"


def statuses(session: Session, stage: Stage) -> dict[int, ResultStatus]:
    rows = session.execute(
        select(StageResult.entry_id, StageResult.status).where(StageResult.stage_id == stage.id)
    )
    return {entry: status for entry, status in rows}


@pytest.mark.parametrize("role", [None, *Role])
def test_ACC_1_only_a_commissaire_records_events(
    app: FastAPI, session: Session, live: TestClient, stage: Stage, role: Role | None
) -> None:
    entry = stage.edition.entries[0]
    links = {
        Role.RIDER: {"rider_id": entry.rider_id},
        Role.TEAM_STAFF: {"team_id": entry.team_id},
    }
    browser = sign_in(app, session, role, **links.get(role, {})) if role else TestClient(app)
    expected = {None: 401, Role.COMMISSAIRE: 204}.get(role, 403)
    add(live, stage, event("crash"))
    [saved] = page_of(live, stage)["events"]

    assert add(browser, stage, event("crash")) == expected
    assert change(browser, saved, event("crash", note="Wet road")) == expected
    [saved] = [now for now in page_of(live, stage)["events"] if now["id"] == saved["id"]]
    assert delete(browser, saved) == expected


def test_signed_in_users_see_the_latest_event_first(
    live: TestClient, fan: TestClient, stage: Stage
) -> None:
    rider, other = entry_id(stage.edition, "A"), entry_id(stage.edition, "B")
    add(live, stage, event("crash", rider, other, kilometre=91.5, note="  On a wet corner "))
    add(live, stage, event("attack", rider, kilometre=60))

    shown = [
        (one["kind"], one["kilometre"], one["note"], [entry["id"] for entry in one["entries"]])
        for one in page_of(fan, stage)["events"]
    ]
    assert shown == [
        ("crash", 91.5, "On a wet corner", [rider, other]),
        ("attack", 60.0, None, [rider]),
    ]


def test_LIVE_3_kilometre_is_filled_in_from_the_riders(live: TestClient, stage: Stage) -> None:
    first, *_, last = groups_of(live, stage)
    assert first["kilometre"] > last["kilometre"]
    in_front, behind = first["entries"][0]["id"], last["entries"][0]["id"]

    add(live, stage, event("note", note="Rain"))
    add(live, stage, event("attack", in_front))
    add(live, stage, event("abandon", behind))
    add(live, stage, event("crash", in_front, behind))

    kilometres = {one["kind"]: one["kilometre"] for one in page_of(live, stage)["events"]}
    assert kilometres == {
        "note": first["kilometre"],
        "attack": first["kilometre"],
        "abandon": last["kilometre"],
        # Both riders must have been there.
        "crash": last["kilometre"],
    }


def test_LIVE_3_event_cannot_be_ahead_of_its_riders(live: TestClient, stage: Stage) -> None:
    first, *_, last = groups_of(live, stage)
    behind = last["entries"][0]["id"]
    just_ahead = round(last["kilometre"] + 0.1, 1)

    assert add(live, stage, event("crash", behind, kilometre=just_ahead)) == 409
    assert add(live, stage, event("crash", behind, kilometre=last["kilometre"])) == 204
    assert add(live, stage, event("crash", kilometre=first["kilometre"])) == 204
    assert add(live, stage, event("crash", kilometre=-1)) == 422


@pytest.mark.parametrize(
    ("new_event", "expected"),
    [
        (event("attack"), 422),
        (event("abandon"), 422),
        (event("crash"), 204),
        (event("note", note="Rain"), 204),
        (event("note", note="  "), 422),
        (event("penalty"), 422),
    ],
)
def test_LIVE_4_only_attacks_and_abandons_need_a_rider(
    live: TestClient, stage: Stage, new_event: dict[str, Any], expected: int
) -> None:
    assert add(live, stage, new_event) == expected


def test_RES_8_rider_who_left_earlier_cannot_be_in_an_event(
    commissaire: TestClient, session: Session, stage: Stage
) -> None:
    left = session.scalars(
        select(StageResult).where(StageResult.entry_id == entry_id(stage.edition, "L"))
    ).one()
    left.status, left.position, left.time_seconds = ResultStatus.DNF, None, None
    session.flush()
    start(commissaire, stage)

    assert add(commissaire, stage, event("crash", left.entry_id)) == 422
    assert add(commissaire, stage, event("crash", 0)) == 422


def test_LIVE_5_events_are_added_only_while_live(
    commissaire: TestClient, time: CurrentTime, session: Session, stage: Stage
) -> None:
    assert add(commissaire, stage, event("crash")) == 409

    start(commissaire, stage)
    add(commissaire, stage, event("crash"))
    add(commissaire, stage, event("note", note="Start"))
    finish(commissaire, time, stage)
    assert add(commissaire, stage, event("crash")) == 409

    note, crash = page_of(commissaire, stage)["events"]
    assert change(commissaire, crash, event("crash", note="Everyone is fine", kilometre=0)) == 204
    assert delete(commissaire, note) == 204
    [crash] = page_of(commissaire, stage)["events"]
    assert crash["note"] == "Everyone is fine"

    stage.state = StageState.OFFICIAL
    session.flush()
    assert change(commissaire, crash, event("crash", kilometre=0)) == 409
    assert delete(commissaire, crash) == 409


def test_LIVE_6_abandon_takes_the_rider_out_of_the_race(
    live: TestClient, client: TestClient, time: CurrentTime, session: Session, stage: Stage
) -> None:
    before = riders_on_the_road(live, stage)
    after_climb, before_climb, *others = before

    assert add(live, stage, event("abandon", after_climb)) == 204
    assert add(live, stage, event("abandon", before_climb, kilometre=CLIMB_KM - 0.1)) == 204

    assert riders_on_the_road(live, stage) == others
    page = page_of(live, stage)
    virtual = {row["entry"]["id"] for row in page["live"]["virtual_general"]}
    assert virtual == set(others)
    [active] = client.get("/api/v1/home").json()["active"]
    assert [row["entry"]["id"] for row in active["top_ten"]] == others[:10]

    finish(live, time, stage)
    saved = statuses(session, stage)
    assert {entry for entry, status in saved.items() if status is ResultStatus.DNF} == {
        after_climb,
        before_climb,
    }
    assert len(saved) == len(RIDERS)
    places = session.scalars(select(WaypointResult.entry_id)).all()
    assert set(places) == {after_climb, *others}


def test_LIVE_6_deleting_an_abandon_brings_the_rider_back(live: TestClient, stage: Stage) -> None:
    before = page_of(live, stage)["live"]
    rider = before["groups"][0]["entries"][0]["id"]
    add(live, stage, event("abandon", rider))
    assert page_of(live, stage)["live"] != before
    [saved] = page_of(live, stage)["events"]

    assert delete(live, saved) == 204

    assert page_of(live, stage)["live"] == before
    assert page_of(live, stage)["events"] == []


def test_LIVE_6_changing_the_kind_or_the_rider_of_an_abandon_counts(
    live: TestClient, stage: Stage
) -> None:
    first, second, *others = riders_on_the_road(live, stage)
    add(live, stage, event("abandon", first))

    change(live, page_of(live, stage)["events"][0], event("abandon", second))
    assert riders_on_the_road(live, stage) == [first, *others]

    change(live, page_of(live, stage)["events"][0], event("crash", second))
    assert riders_on_the_road(live, stage) == [first, second, *others]


def test_LIVE_6_rider_abandons_only_once_and_not_after_the_finish(
    live: TestClient, time: CurrentTime, stage: Stage
) -> None:
    rider, other, *_ = riders_on_the_road(live, stage)
    assert add(live, stage, event("abandon", rider)) == 204
    assert add(live, stage, event("abandon", rider, other)) == 409
    # The same event can still be changed.
    [saved] = page_of(live, stage)["events"]
    assert change(live, saved, event("abandon", rider, kilometre=90)) == 204

    set_clock(live, stage, is_running=True, speed=30)
    while groups_of(live, stage)[0]["kilometre"] < stage.distance_km:
        time.pass_seconds(2)
    winner = riders_on_the_road(live, stage)[0]
    assert add(live, stage, event("abandon", winner)) == 409
    # Also not at a kilometre before the finish.
    assert add(live, stage, event("abandon", winner, kilometre=100)) == 409
    # The rider who left would have finished by now, but the event can still be changed.
    [saved] = page_of(live, stage)["events"]
    assert change(live, saved, event("abandon", rider, kilometre=90, note="Knee")) == 204


def test_LIVE_6_after_the_finish_events_do_not_change_the_result(
    live: TestClient, time: CurrentTime, session: Session, stage: Stage
) -> None:
    rider, other, *_ = riders_on_the_road(live, stage)
    add(live, stage, event("abandon", rider))
    add(live, stage, event("attack", other, kilometre=20))
    finish(live, time, stage)
    abandon, attack = page_of(live, stage)["events"]

    assert delete(live, abandon) == 204
    assert change(live, attack, event("abandon", other, kilometre=20)) == 204

    saved = statuses(session, stage)
    assert (saved[rider], saved[other]) == (ResultStatus.DNF, ResultStatus.FINISHED)


def test_stage_ends_when_everyone_still_riding_abandons(
    live: TestClient, session: Session, stage: Stage
) -> None:
    assert add(live, stage, event("abandon", *riders_on_the_road(live, stage))) == 204

    page = page_of(live, stage)
    assert (page["state"], page["top_ten"]) == ("provisional", [])
    assert set(statuses(session, stage).values()) == {ResultStatus.DNF}
    # They all passed the climb before they left.
    assert len(session.scalars(select(WaypointResult)).all()) == len(RIDERS)


def test_LIVE_5_abandon_of_the_last_rider_can_be_changed_after_the_finish(
    live: TestClient, time: CurrentTime, stage: Stage
) -> None:
    set_clock(live, stage, is_running=True, speed=60)
    while groups_of(live, stage)[0]["kilometre"] < stage.distance_km - 5:
        time.pass_seconds(2)
    set_clock(live, stage, is_running=True, speed=1)
    while groups_of(live, stage)[-2]["kilometre"] < stage.distance_km:
        time.pass_seconds(5)
    # The others have finished, so the stage ends a little later, when the last group gives up.
    time.pass_seconds(5)
    last = [entry["id"] for entry in groups_of(live, stage)[-1]["entries"]]
    assert add(live, stage, event("abandon", *last)) == 204
    page = page_of(live, stage)
    assert page["state"] == "provisional"
    [saved] = page["events"]

    same_place = event("abandon", *last, kilometre=saved["kilometre"], note="Knee")
    assert change(live, saved, same_place) == 204


def test_nobody_is_shown_when_the_last_riders_have_just_abandoned(
    live: TestClient, time: CurrentTime, session: Session, stage: Stage
) -> None:
    """Another request can see this for a moment, before the stage becomes provisional."""
    add(live, stage, event("abandon", *riders_on_the_road(live, stage)))

    assert stage.state is StageState.LIVE
    assert find_live_race(session, stage, time()) is None


def test_LIVE_7_other_events_do_not_change_the_race(live: TestClient, stage: Stage) -> None:
    before = page_of(live, stage)["live"]
    rider = riders_on_the_road(live, stage)[0]

    add(live, stage, event("attack", rider))
    add(live, stage, event("crash", rider))
    add(live, stage, event("note", rider, note="Changed the bike"))

    assert page_of(live, stage)["live"] == before


def test_second_commissaire_does_not_overwrite_an_event(live: TestClient, stage: Stage) -> None:
    add(live, stage, event("crash"))
    [seen_by_both] = page_of(live, stage)["events"]

    assert change(live, seen_by_both, event("crash", note="First")) == 204
    assert change(live, seen_by_both, event("crash", note="Second")) == 409

    [saved] = page_of(live, stage)["events"]
    assert saved["note"] == "First"


def test_second_commissaire_does_not_delete_a_changed_event(live: TestClient, stage: Stage) -> None:
    rider = riders_on_the_road(live, stage)[0]
    add(live, stage, event("crash", rider))
    [seen_by_both] = page_of(live, stage)["events"]

    assert change(live, seen_by_both, event("abandon", rider)) == 204
    assert delete(live, seen_by_both) == 409

    assert rider not in riders_on_the_road(live, stage)


def test_event_that_does_not_exist(live: TestClient, stage: Stage) -> None:
    add(live, stage, event("crash"))
    [saved] = page_of(live, stage)["events"]
    delete(live, saved)

    assert delete(live, saved) == 404
    assert change(live, saved, event("crash")) == 404
