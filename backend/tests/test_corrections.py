"""Corrections through the API, on the tour from section 6 of the rules.

Stage 1: A 4:00:00, B 4:00:00, C 4:00:05. Stage 2: B 4:00:00, A 4:00:20, C did not finish.
"""

from typing import Any

import pytest
from conftest import CurrentTime, sign_in
from factories import FOUR_HOURS, add_edition, add_entries, add_results, entry_id
from fastapi import FastAPI
from fastapi.testclient import TestClient
from live_helpers import ONE_DAY, page_of, start
from review_helpers import (
    add_sprint,
    confirm,
    correct,
    decisions,
    place_at,
    provisional_order,
    public_order,
    reopen,
    role_browser,
    standings,
)
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from app.domain.types import Role, StageState
from app.models import DecisionLog, Edition, Stage, WaypointResult
from app.services.simulation import find_starters

SCHEDULED, LIVE = StageState.SCHEDULED, StageState.LIVE
PROVISIONAL, OFFICIAL = StageState.PROVISIONAL, StageState.OFFICIAL


def preview_of(browser: TestClient, stage: Stage) -> dict[str, Any]:
    return browser.get(f"/api/v1/stages/{stage.id}/preview").json()


def sprint_order(browser: TestClient, stage: Stage, path: str = "/provisional") -> list[str]:
    [sprint] = browser.get(f"/api/v1/stages/{stage.id}{path}").json()["waypoints"]
    return [place["entry"]["rider_name"] for place in sprint["places"]]


@pytest.mark.parametrize("role", [None, *Role])
def test_ACC_3_only_a_commissaire_corrects_and_sees_the_effect(
    app: FastAPI, session: Session, tour: Edition, reviewed: Stage, role: Role | None
) -> None:
    sprint = add_sprint(session, reviewed, "C", "A")
    browser = role_browser(app, session, tour, role)
    is_commissaire = role is Role.COMMISSAIRE
    refusal = 403 if role else 401

    assert correct(browser, reviewed, "B", "DSQ") == (204 if is_commissaire else refusal)
    assert place_at(browser, sprint, reviewed, "A", 1) == (204 if is_commissaire else refusal)
    preview = browser.get(f"/api/v1/stages/{reviewed.id}/preview")
    assert preview.status_code == (200 if is_commissaire else refusal)


def test_COR_1_status(commissaire: TestClient, reviewed: Stage) -> None:
    assert correct(commissaire, reviewed, "B", "DSQ") == 204

    assert provisional_order(commissaire, reviewed) == [("A", 1), ("C", "DNF"), ("B", "DSQ")]


def test_COR_1_rider_who_did_finish_gets_a_place(commissaire: TestClient, reviewed: Stage) -> None:
    assert correct(commissaire, reviewed, "C", time=FOUR_HOURS + 10) == 204

    assert provisional_order(commissaire, reviewed) == [("B", 1), ("C", 2), ("A", 3)]


def test_COR_1_time_and_position(commissaire: TestClient, reviewed: Stage) -> None:
    assert correct(commissaire, reviewed, "A", time=FOUR_HOURS) == 204
    # The place follows from the time, and B was in front.
    assert provisional_order(commissaire, reviewed)[:2] == [("B", 1), ("A", 2)]

    assert correct(commissaire, reviewed, "A", time=FOUR_HOURS, position=1) == 204
    assert provisional_order(commissaire, reviewed)[:2] == [("A", 1), ("B", 2)]


@pytest.mark.parametrize(
    "correction",
    [
        {"rider": "A", "time": FOUR_HOURS + 20, "position": 1},
        {"rider": "A", "time": FOUR_HOURS + 20, "position": 3},
        # Nothing would change.
        {"rider": "A", "time": FOUR_HOURS + 20, "position": 2},
        {"rider": "C", "status": "DNF"},
        # The status does not fit the time and the position.
        {"rider": "A"},
        {"rider": "A", "status": "DSQ", "time": FOUR_HOURS + 20},
        {"rider": "A", "status": "DSQ", "position": 2},
        {"rider": "A", "time": 0},
        {"rider": "A", "time": ONE_DAY},
    ],
)
def test_RES_4_impossible_correction_changes_nothing(
    commissaire: TestClient, reviewed: Stage, correction: dict[str, Any]
) -> None:
    before = provisional_order(commissaire, reviewed)

    assert correct(commissaire, reviewed, **correction) == 422
    assert provisional_order(commissaire, reviewed) == before
    assert decisions(commissaire, reviewed) == []


def test_RES_1_times_are_whole_seconds(commissaire: TestClient, reviewed: Stage) -> None:
    before = provisional_order(commissaire, reviewed)

    assert correct(commissaire, reviewed, "A", time=FOUR_HOURS + 0.5) == 422

    assert provisional_order(commissaire, reviewed) == before


@pytest.mark.parametrize("state", [SCHEDULED, LIVE, OFFICIAL])
def test_COR_2_only_a_provisional_result_can_be_corrected(
    commissaire: TestClient, session: Session, tour: Edition, state: StageState
) -> None:
    stage = tour.stages[2]
    add_results(session, tour, 3, ("A", FOUR_HOURS), ("B", FOUR_HOURS))
    sprint = add_sprint(session, stage, "A", "B")
    stage.state = state
    session.flush()

    assert correct(commissaire, stage, "A", "DSQ") == 409
    assert place_at(commissaire, sprint, stage, "B", 1) == 409


@pytest.mark.parametrize("reason", ["", "   "])
def test_COR_3_correction_needs_a_reason(
    commissaire: TestClient, session: Session, reviewed: Stage, reason: str
) -> None:
    sprint = add_sprint(session, reviewed, "C", "A")

    assert correct(commissaire, reviewed, "B", "DSQ", reason=reason) == 422
    assert place_at(commissaire, sprint, reviewed, "A", 1, reason=reason) == 422
    assert decisions(commissaire, reviewed) == []


def test_COR_5_log_has_the_old_and_the_new_value(
    commissaire: TestClient, time: CurrentTime, session: Session, reviewed: Stage
) -> None:
    sprint = add_sprint(session, reviewed, "C", "A")
    correct(commissaire, reviewed, "A", time=FOUR_HOURS - 60, reason=" Wrong transponder ")
    correct(commissaire, reviewed, "B", "DSQ", reason="Took a car")
    place_at(commissaire, sprint, reviewed, "A", 1)

    at_sprint, disqualification, new_time = decisions(commissaire, reviewed)
    no_state = {"state": None}
    assert new_time["entry"]["rider_name"] == "A"
    assert new_time["waypoint"] is None
    assert new_time["decided_at"] == "2026-06-12T12:00:00Z"
    assert new_time["reason"] == "Wrong transponder"
    finished = {"status": "FINISHED", **no_state}
    assert new_time["old_value"] == {**finished, "position": 2, "time_seconds": FOUR_HOURS + 20}
    assert new_time["new_value"] == {**finished, "position": 1, "time_seconds": FOUR_HOURS - 60}

    # A had already moved B to the second place.
    assert disqualification["old_value"] == {**finished, "position": 2, "time_seconds": FOUR_HOURS}
    assert disqualification["new_value"] == {
        "status": "DSQ",
        "position": None,
        "time_seconds": None,
        **no_state,
    }
    assert at_sprint["entry"]["rider_name"] == "A"
    assert at_sprint["waypoint"]["kilometre"] == 40
    assert (at_sprint["old_value"]["position"], at_sprint["new_value"]["position"]) == (2, 1)


def test_two_commissaires_do_not_overwrite_each_other(
    app: FastAPI, session: Session, commissaire: TestClient, reviewed: Stage
) -> None:
    seen_version = reviewed.version
    assert correct(commissaire, reviewed, "B", "DSQ") == 204

    other = sign_in(app, session, Role.COMMISSAIRE)
    assert correct(other, reviewed, "A", "DSQ", version=seen_version) == 409
    assert confirm(other, reviewed, version=seen_version) == 409
    assert provisional_order(commissaire, reviewed)[0] == ("A", 1)


def test_rider_without_a_result_cannot_be_corrected(
    commissaire: TestClient, session: Session, reviewed: Stage
) -> None:
    sprint = add_sprint(session, reviewed, "C", "A")
    add_entries(session, reviewed.edition, "D", team="Other Team")

    assert correct(commissaire, reviewed, "D", "DSQ") == 404
    assert place_at(commissaire, sprint, reviewed, "D", 1) == 404


def test_COR_1_order_at_a_sprint(
    commissaire: TestClient, session: Session, reviewed: Stage
) -> None:
    sprint = add_sprint(session, reviewed, "C", "A")

    # B was missing, and a sprint counts for a rider who left the race later.
    assert place_at(commissaire, sprint, reviewed, "B", 1) == 204
    assert sprint_order(commissaire, reviewed) == ["B", "C", "A"]
    assert place_at(commissaire, sprint, reviewed, "C", None) == 204
    assert sprint_order(commissaire, reviewed) == ["B", "A"]

    assert place_at(commissaire, sprint, reviewed, "C", None) == 422
    assert place_at(commissaire, sprint, reviewed, "B", 1) == 422
    assert place_at(commissaire, sprint, reviewed, "C", 4) == 422
    positions = session.scalars(select(WaypointResult.position).order_by(WaypointResult.position))
    assert positions.all() == [1, 2]


def test_RES_6_disqualification_does_not_change_the_sprint_of_the_same_stage(
    commissaire: TestClient, session: Session, reviewed: Stage
) -> None:
    add_sprint(session, reviewed, "B", "A")

    correct(commissaire, reviewed, "B", "DSQ")

    assert sprint_order(commissaire, reviewed) == ["B", "A"]


def test_COR_4_preview_shows_the_general_classification_after_the_confirmation(
    commissaire: TestClient, tour: Edition, reviewed: Stage
) -> None:
    def rows(preview: dict[str, Any]) -> list[tuple]:
        return [
            (row["entry"]["rider_name"], row["old_position"], row["gap_seconds"])
            for row in preview["general"]
        ]

    def leaving(preview: dict[str, Any]) -> list[tuple]:
        return [(row["entry"]["rider_name"], row["old_position"]) for row in preview["leaving"]]

    # After stage 1, A leads B by 4 seconds. On stage 2, B gains 20 seconds and 4 of bonuses.
    preview = preview_of(commissaire, reviewed)
    assert (preview["stages_before"], preview["stages_after"]) == (1, 2)
    assert rows(preview) == [("B", 2, 0), ("A", 1, 20)]
    assert leaving(preview) == [("C", 3)]

    # With a time of 4:00:00 for A, only the bonuses are left: A has 16 seconds, B too. Both have
    # places 1 and 2, so the better place on stage 2 decides.
    correct(commissaire, reviewed, "A", time=FOUR_HOURS)
    assert rows(preview_of(commissaire, reviewed)) == [("B", 2, 0), ("A", 1, 0)]

    correct(commissaire, reviewed, "B", "DSQ")
    preview = preview_of(commissaire, reviewed)
    assert rows(preview) == [("A", 1, 0)]
    assert leaving(preview) == [("B", 2), ("C", 3)]

    # Nothing is public yet, and the confirmation does exactly what the preview promised.
    assert standings(commissaire, tour)["after_stage"] == 1
    confirm(commissaire, reviewed)
    general = standings(commissaire, tour)["general"]
    assert [row["entry"]["rider_name"] for row in general] == ["A"]


def test_COR_4_preview_after_reopening_an_earlier_stage(
    commissaire: TestClient, tour: Edition
) -> None:
    first = tour.stages[0]
    reopen(commissaire, first)
    correct(commissaire, first, "A", "DSQ")

    preview = preview_of(commissaire, first)

    # The public sees no standings now. After the confirmation, stage 2 counts again as well.
    assert (preview["stages_before"], preview["stages_after"]) == (0, 2)
    assert [row["entry"]["rider_name"] for row in preview["general"]] == ["B"]
    assert preview["general"][0]["old_position"] is None


def test_COR_4_preview_leaves_a_disqualified_rider_out_of_later_stages(
    commissaire: TestClient, session: Session
) -> None:
    edition = add_edition(session, "Short Tour", [OFFICIAL, OFFICIAL])
    add_entries(session, edition, "D", "E", "F")
    for number in (1, 2):
        add_results(session, edition, number, *((rider, FOUR_HOURS) for rider in "DEF"))
    first = edition.stages[0]
    reopen(commissaire, first)
    correct(commissaire, first, "D", "DSQ")

    general = preview_of(commissaire, first)["general"]

    # E and F move up to places 1 and 2 on both stages: 20 against 12 seconds of bonuses.
    gaps = [(row["entry"]["rider_name"], row["gap_seconds"]) for row in general]
    assert gaps == [("E", 0), ("F", 8)]


def test_COR_4_confirmation_changes_nothing_before_an_earlier_stage_is_official(
    commissaire: TestClient, tour: Edition, reviewed: Stage
) -> None:
    reopen(commissaire, tour.stages[0])

    preview = preview_of(commissaire, reviewed)

    assert (preview["stages_before"], preview["stages_after"]) == (0, 0)
    assert preview["general"] == []


def test_CLS_4_one_day_race_has_no_preview(commissaire: TestClient, session: Session) -> None:
    classic = add_edition(session, "Classic", [PROVISIONAL])
    add_entries(session, classic, "D", "E")
    add_results(session, classic, 1, ("D", FOUR_HOURS), ("E", FOUR_HOURS))

    assert commissaire.get(f"/api/v1/stages/{classic.stages[0].id}/preview").status_code == 404
    assert correct(commissaire, classic.stages[0], "E", time=FOUR_HOURS, position=1) == 204


def test_only_a_provisional_stage_has_a_preview(commissaire: TestClient, tour: Edition) -> None:
    for stage in (tour.stages[0], tour.stages[2]):
        assert commissaire.get(f"/api/v1/stages/{stage.id}/preview").status_code == 404


def disqualify_on_first_stage(commissaire: TestClient, tour: Edition, rider: str) -> None:
    first = tour.stages[0]
    assert reopen(commissaire, first) == 204
    assert correct(commissaire, first, rider, "DSQ") == 204
    assert confirm(commissaire, first) == 204


def test_RES_8_disqualified_rider_does_not_count_on_later_stages(
    commissaire: TestClient, fan: TestClient, session: Session, tour: Edition
) -> None:
    second = tour.stages[1]
    add_sprint(session, second, "B", "C", "A")
    before = [page_of(fan, stage) for stage in tour.stages]
    standings_before = standings(fan, tour)
    disqualify_on_first_stage(commissaire, tour, "B")

    assert public_order(fan, second) == [("A", 1), ("C", "DNF")]
    assert sprint_order(fan, second, path="") == ["C", "A"]
    assert page_of(fan, second)["results"][0]["gap_seconds"] == 0

    race = fan.get(f"/api/v1/editions/{tour.id}").json()
    assert [stage["winner"] and stage["winner"]["rider_name"] for stage in race["stages"]] == [
        "A",
        "A",
        None,
    ]
    left = {row["entry"]["rider_name"]: row["left_on_stage"] for row in race["start_list"]}
    assert left == {"A": None, "B": 1, "C": 2}

    # A: 4:00:00 and 4:00:20, minus 10 and 10 at the finish and 2 for the second place at the
    # sprint, because B no longer counts there.
    [leader] = standings(fan, tour)["general"]
    assert leader["time_seconds"] == 2 * FOUR_HOURS + 20 - 22

    rider_id = next(entry.rider_id for entry in tour.entries if entry.rider.name == "B")
    profile = fan.get(f"/api/v1/riders/{rider_id}").json()
    assert profile["stage_wins"] == 0
    assert [row["stage_number"] for row in profile["races"][0]["stages"]] == [1]

    # Nothing was deleted, so everything is back after the disqualification is undone.
    first = tour.stages[0]
    reopen(commissaire, first)
    correct(commissaire, first, "B", time=FOUR_HOURS)
    confirm(commissaire, first)
    after = [page_of(fan, stage) for stage in tour.stages]
    for page in [*before, *after]:
        del page["version"]
    assert after == before
    assert standings(fan, tour) == standings_before


def test_RES_8_disqualification_is_not_visible_before_the_confirmation(
    commissaire: TestClient, fan: TestClient, tour: Edition
) -> None:
    second = tour.stages[1]
    before = public_order(fan, second)
    reopen(commissaire, tour.stages[0])
    correct(commissaire, tour.stages[0], "B", "DSQ")

    assert public_order(fan, second) == before


def test_RES_8_reopening_does_not_bring_a_disqualified_rider_back(
    commissaire: TestClient, fan: TestClient, tour: Edition
) -> None:
    first, second, _ = tour.stages
    disqualify_on_first_stage(commissaire, tour, "B")
    without_b = [("A", 1), ("C", "DNF")]

    reopen(commissaire, first)
    assert public_order(fan, second) == without_b
    correct(commissaire, first, "B", time=FOUR_HOURS)
    assert public_order(fan, second) == without_b

    confirm(commissaire, first)
    assert public_order(fan, second) == [("B", 1), ("A", 2), ("C", "DNF")]


def test_RES_8_later_stage_can_be_corrected_without_the_disqualified_rider(
    commissaire: TestClient, session: Session, tour: Edition, reviewed: Stage
) -> None:
    sprint = add_sprint(session, reviewed, "B", "A", "C")
    disqualify_on_first_stage(commissaire, tour, "B")
    assert provisional_order(commissaire, reviewed) == [("A", 1), ("C", "DNF")]

    assert correct(commissaire, reviewed, "B", "DNF") == 404
    assert correct(commissaire, reviewed, "C", time=FOUR_HOURS + 20, position=1) == 204
    assert provisional_order(commissaire, reviewed) == [("C", 1), ("A", 2)]
    assert place_at(commissaire, sprint, reviewed, "C", 1) == 204
    assert sprint_order(commissaire, reviewed) == ["C", "A"]
    # The database checks at the end of a transaction that every position is used once.
    session.execute(text("SET CONSTRAINTS ALL IMMEDIATE"))
    session.execute(text("SET CONSTRAINTS ALL DEFERRED"))

    # B counts again and still has the best time and the first place at the sprint.
    first = tour.stages[0]
    reopen(commissaire, first)
    correct(commissaire, first, "B", time=FOUR_HOURS)
    confirm(commissaire, first)
    assert provisional_order(commissaire, reviewed) == [("B", 1), ("C", 2), ("A", 3)]
    assert sprint_order(commissaire, reviewed) == ["B", "C", "A"]


def test_RES_8_nobody_confirms_a_result_that_an_earlier_stage_has_changed(
    commissaire: TestClient, tour: Edition, reviewed: Stage
) -> None:
    seen_version = reviewed.version
    disqualify_on_first_stage(commissaire, tour, "B")

    assert confirm(commissaire, reviewed, version=seen_version) == 409
    assert confirm(commissaire, reviewed) == 204


def test_RES_8_only_riders_who_finished_every_stage_start_the_next_one(
    commissaire: TestClient, session: Session, tour: Edition
) -> None:
    second, third = tour.stages[1:]

    def starters(stage: Stage) -> set[int]:
        return {starter.entry_id for starter in find_starters(session, stage)}

    everyone = {entry.id for entry in tour.entries}
    assert starters(third) == everyone - {entry_id(tour, "C")}

    disqualify_on_first_stage(commissaire, tour, "B")
    assert starters(third) == {entry_id(tour, "A")}
    # The second stage is over and stays as it was ridden.
    assert starters(second) == everyone

    # C gets a place on stage 2 only after stage 3, and so did not ride it.
    add_results(session, tour, 3, ("A", FOUR_HOURS))
    third.state = OFFICIAL
    session.flush()
    reopen(commissaire, second)
    correct(commissaire, second, "C", time=FOUR_HOURS + 30)
    confirm(commissaire, second)
    session.add(
        Stage(
            edition_id=tour.id,
            number=4,
            date=third.date,
            type=third.type,
            distance_km=100,
            state=SCHEDULED,
        )
    )
    session.flush()
    session.expire_all()
    assert starters(tour.stages[3]) == {entry_id(tour, "A")}


def ride_third_stage_without_c(session: Session, tour: Edition, state: StageState) -> Stage:
    third = tour.stages[2]
    add_results(session, tour, 3, ("A", FOUR_HOURS), ("B", FOUR_HOURS + 5))
    third.state = state
    session.flush()
    return third


def give_c_a_place_on_second_stage(commissaire: TestClient, tour: Edition) -> None:
    second = tour.stages[1]
    assert reopen(commissaire, second) == 204
    assert correct(commissaire, second, "C", time=FOUR_HOURS + 30) == 204
    assert confirm(commissaire, second) == 204


def exit_of_c(browser: TestClient, edition: Edition) -> tuple[int | None, str | None]:
    start_list = browser.get(f"/api/v1/editions/{edition.id}").json()["start_list"]
    [row] = [row for row in start_list if row["entry"]["rider_name"] == "C"]
    return row["left_on_stage"], row["left_with_status"]


def test_RES_9_rider_who_is_back_did_not_start_the_first_missed_stage(
    commissaire: TestClient, fan: TestClient, session: Session, tour: Edition
) -> None:
    second = tour.stages[1]
    third = ride_third_stage_without_c(session, tour, OFFICIAL)
    standings_before = standings(fan, tour)
    assert exit_of_c(fan, tour) == (2, "DNF")
    assert public_order(fan, third) == [("A", 1), ("B", 2)]

    # Nobody sees it before the confirmation.
    reopen(commissaire, second)
    correct(commissaire, second, "C", time=FOUR_HOURS + 30)
    assert public_order(fan, third) == [("A", 1), ("B", 2)]
    confirm(commissaire, second)

    assert public_order(fan, second) == [("B", 1), ("A", 2), ("C", 3)]
    assert public_order(fan, third) == [("A", 1), ("B", 2), ("C", "DNS")]
    assert exit_of_c(fan, tour) == (3, "DNS")
    # C is in the general classification only after finishing every stage, so it stays the same.
    assert standings(fan, tour)["general"] == standings_before["general"]
    rider_id = next(entry.rider_id for entry in tour.entries if entry.rider.name == "C")
    [race] = fan.get(f"/api/v1/riders/{rider_id}").json()["races"]
    assert [stage["status"] for stage in race["stages"]] == ["FINISHED", "FINISHED", "DNS"]

    # The status goes away together with the place on the second stage.
    reopen(commissaire, second)
    correct(commissaire, second, "C", "DNF")
    confirm(commissaire, second)
    assert public_order(fan, third) == [("A", 1), ("B", 2)]
    assert exit_of_c(fan, tour) == (2, "DNF")


def test_RES_9_rider_who_did_not_ride_has_nothing_to_correct(
    commissaire: TestClient, session: Session, tour: Edition
) -> None:
    third = ride_third_stage_without_c(session, tour, PROVISIONAL)
    sprint = add_sprint(session, third, "A")
    give_c_a_place_on_second_stage(commissaire, tour)

    provisional = commissaire.get(f"/api/v1/stages/{third.id}/provisional").json()
    assert provisional["absent_entry_ids"] == [entry_id(tour, "C")]
    assert correct(commissaire, third, "C", time=FOUR_HOURS) == 404
    assert place_at(commissaire, sprint, third, "C", 1) == 404

    # The others can still be corrected, also to the same status.
    assert correct(commissaire, third, "B", "DNS") == 204
    assert provisional_order(commissaire, third) == [("A", 1), ("B", "DNS"), ("C", "DNS")]
    provisional = commissaire.get(f"/api/v1/stages/{third.id}/provisional").json()
    assert provisional["absent_entry_ids"] == [entry_id(tour, "C")]
    assert correct(commissaire, third, "B", time=FOUR_HOURS + 5) == 204


def test_RES_9_status_stays_while_the_missed_stage_is_reopened(
    commissaire: TestClient, fan: TestClient, session: Session, tour: Edition
) -> None:
    third = ride_third_stage_without_c(session, tour, OFFICIAL)
    give_c_a_place_on_second_stage(commissaire, tour)

    assert reopen(commissaire, third) == 204
    assert provisional_order(commissaire, third) == [("A", 1), ("B", 2), ("C", "DNS")]
    assert confirm(commissaire, third) == 204
    assert public_order(fan, third) == [("A", 1), ("B", 2), ("C", "DNS")]


def test_events_can_still_change_after_a_correction_of_an_earlier_stage(
    commissaire: TestClient, time: CurrentTime, stage: Stage
) -> None:
    start(commissaire, stage)
    time.pass_seconds(60)
    crash = {"kind": "crash", "entry_ids": [entry_id(stage.edition, "A")], "kilometre": None}
    path = f"/api/v1/stages/{stage.id}/events"
    assert commissaire.post(path, json={**crash, "note": None}).status_code == 204
    time.pass_seconds(ONE_DAY)
    assert page_of(commissaire, stage)["state"] == "provisional"
    disqualify_on_first_stage(commissaire, stage.edition, "A")

    [event] = page_of(commissaire, stage)["events"]
    change = {**crash, "kilometre": 1, "note": "Wet corner", "version": event["version"]}
    assert commissaire.patch(f"/api/v1/events/{event['id']}", json=change).status_code == 204


def test_whole_stage_from_the_start_to_the_standings(
    commissaire: TestClient, fan: TestClient, time: CurrentTime, session: Session, stage: Stage
) -> None:
    """Run a stage, record an abandon, correct the result, confirm it, check the standings."""
    edition = stage.edition
    start(commissaire, stage)
    time.pass_seconds(60)
    abandon = {
        "kind": "abandon",
        "entry_ids": [entry_id(edition, "L")],
        "kilometre": None,
        "note": None,
    }
    commissaire.post(f"/api/v1/stages/{stage.id}/events", json=abandon)
    time.pass_seconds(ONE_DAY)

    result = commissaire.get(f"/api/v1/stages/{stage.id}/provisional").json()["results"]
    winner = result[0]["entry"]["rider_name"]
    assert result[-1]["entry"]["rider_name"] == "L"
    assert correct(commissaire, stage, winner, "DSQ", reason="Blocked another rider") == 204
    assert public_order(fan, stage) == []
    assert standings(fan, edition)["after_stage"] == 1

    assert confirm(commissaire, stage) == 204

    official = public_order(fan, stage)
    assert official[0] == (result[1]["entry"]["rider_name"], 1)
    assert official[-2:] == [("L", "DNF"), (winner, "DSQ")]
    # Stage 1 took everyone 4:00:00 plus 10 seconds for each rider in front.
    bonuses = {1: 10, 2: 6, 3: 4}
    names = "ABCDEFGHIJKL"
    expected = {}
    for position, row in enumerate(result[1:-1], start=1):
        name = row["entry"]["rider_name"]
        first_stage = FOUR_HOURS + 10 * names.index(name) - bonuses.get(names.index(name) + 1, 0)
        expected[name] = first_stage + row["time_seconds"] - bonuses.get(position, 0)
    page = standings(fan, edition)
    general = {row["entry"]["rider_name"]: row["time_seconds"] for row in page["general"]}
    assert page["after_stage"] == 2
    assert general == expected
    assert list(general.values()) == sorted(general.values())
    logged = session.scalar(select(func.count()).select_from(DecisionLog))
    assert logged == 2
