"""The order of a stage after a correction, worked out by hand."""

import pytest

from app.domain.classifications import StageData, WaypointData
from app.domain.corrections import correct_result, move_in_order, put_back, put_back_in_order
from app.domain.race_results import RiddenStage, results_that_count
from app.domain.stage_results import InvalidFinishOrderError, StageResultData, finishers_in_order
from app.domain.types import ResultStatus, WaypointKind

A, B, C, D, E = 1, 2, 3, 4, 5
FINISHED, DNF, DSQ = ResultStatus.FINISHED, ResultStatus.DNF, ResultStatus.DSQ


def finished(entry_id: int, position: int | None, time_seconds: int) -> StageResultData:
    return StageResultData(entry_id, FINISHED, position, time_seconds)


# A and B finished together, then C and D, each alone. E did not finish.
RESULTS = [
    finished(A, 1, 100),
    finished(B, 2, 100),
    finished(C, 3, 105),
    finished(D, 4, 110),
    StageResultData(E, DNF),
]


def order(results: list[StageResultData]) -> list[int]:
    finishers = finishers_in_order(results)
    assert [result.position for result in finishers] == list(range(1, len(finishers) + 1))
    return [result.entry_id for result in finishers]


def test_COR_1_photo_finish_changes_only_the_position() -> None:
    assert order(correct_result(RESULTS, finished(B, 1, 100))) == [B, A, C, D]


@pytest.mark.parametrize(
    ("rider", "time_seconds", "expected"),
    [
        (A, 107, [B, C, A, D]),
        (D, 99, [D, A, B, C]),
        # Into another group: as close to the old place as the time allows.
        (A, 105, [B, A, C, D]),
        (D, 100, [A, B, D, C]),
        (A, 110, [B, C, A, D]),
        # The time still fits the old place.
        (C, 108, [A, B, C, D]),
        # Without an old place, last among riders with the same time.
        (E, 100, [A, B, E, C, D]),
        (E, 200, [A, B, C, D, E]),
    ],
)
def test_COR_1_position_follows_a_new_time(
    rider: int, time_seconds: int, expected: list[int]
) -> None:
    assert order(correct_result(RESULTS, finished(rider, None, time_seconds))) == expected


def test_RES_5_disqualified_winner_makes_everyone_move_up() -> None:
    results = correct_result(RESULTS, StageResultData(A, DSQ))

    assert order(results) == [B, C, D]
    assert StageResultData(A, DSQ) in results


@pytest.mark.parametrize(
    ("corrected", "problem"),
    [
        (finished(C, 1, 105), "faster time"),
        (finished(A, 3, 100), "faster time"),
        (finished(D, 5, 110), "no repeats or missing numbers"),
    ],
)
def test_RES_4_impossible_correction_is_refused(corrected: StageResultData, problem: str) -> None:
    with pytest.raises(InvalidFinishOrderError, match=problem):
        correct_result(RESULTS, corrected)


@pytest.mark.parametrize(
    ("position", "expected"), [(1, [C, A, B]), (2, [A, C, B]), (3, [A, B, C]), (None, [A, B])]
)
def test_COR_1_new_place_at_a_sprint(position: int | None, expected: list[int]) -> None:
    assert move_in_order([A, B, C], C, position) == expected


def test_COR_1_rider_can_be_added_to_a_sprint() -> None:
    assert move_in_order([A, B], C, 2) == [A, C, B]
    assert move_in_order([], C, 1) == [C]


@pytest.mark.parametrize("position", [0, 4])
def test_COR_1_place_at_a_sprint_must_exist(position: int) -> None:
    with pytest.raises(InvalidFinishOrderError, match="between 1 and 3"):
        move_in_order([A, B, C], C, position)


SPRINT = WaypointData(WaypointKind.SPRINT, None, (B, A, C))
SPRINT_WITHOUT_B = WaypointData(WaypointKind.SPRINT, None, (A, C))


def test_RES_8_rider_who_left_does_not_count_on_later_stages() -> None:
    disqualified = StageData((finished(A, 1, 100), finished(C, 2, 105), StageResultData(B, DSQ)))
    later = StageData((finished(B, 1, 90), finished(A, 2, 95), finished(C, 3, 95)), (SPRINT,))

    first, second, third = results_that_count(
        [RiddenStage(disqualified, {B}), RiddenStage(later, set()), RiddenStage(later, set())],
        start_list={A, B, C},
    )

    assert first == disqualified
    assert second == third
    assert order(list(second.results)) == [A, C]
    assert second.waypoints[0].entry_ids == (A, C)


def test_RES_8_provisional_result_does_not_change_later_stages() -> None:
    disqualified = StageData((finished(A, 1, 100), StageResultData(B, DSQ)))
    later = StageData((finished(B, 1, 90), finished(A, 2, 95)))

    _, second = results_that_count(
        [RiddenStage(disqualified, left_the_race=set()), RiddenStage(later, left_the_race=set())],
        start_list={A, B},
    )

    assert second == later


def test_RES_9_only_the_first_missed_stage_gets_a_status() -> None:
    everyone = StageData((finished(A, 1, 100), finished(B, 2, 100), finished(C, 3, 105)))
    without_b = StageData((finished(A, 1, 90), finished(C, 2, 95)), (SPRINT_WITHOUT_B,))

    first, second, third = results_that_count(
        [RiddenStage(stage, left_the_race=set()) for stage in (everyone, without_b, without_b)],
        start_list={A, B, C},
    )

    assert first == everyone
    assert second.results == (*without_b.results, StageResultData(B, ResultStatus.DNS))
    assert second.waypoints == without_b.waypoints
    assert third == without_b


@pytest.mark.parametrize(
    ("counted", "left_out", "expected"),
    [
        # B stays first of its group, although A and C swapped their places.
        ([finished(C, 1, 100), finished(A, 2, 100)], [finished(B, 1, 100)], [B, C, A]),
        # A is now slower than B, so B can only be first.
        ([finished(C, 1, 105), finished(A, 2, 120)], [finished(B, 2, 100)], [B, C, A]),
        # Two riders next to each other keep their order.
        ([finished(A, 1, 100)], [finished(B, 1, 100), finished(C, 2, 100)], [B, C, A]),
        ([finished(A, 1, 100)], [StageResultData(B, DNF)], [A]),
    ],
)
def test_RES_8_saved_result_of_a_rider_who_left_stays_possible(
    counted: list[StageResultData], left_out: list[StageResultData], expected: list[int]
) -> None:
    complete = put_back(counted, left_out)

    assert order(complete) == expected
    assert len(complete) == len(counted) + len(left_out)


def test_RES_8_saved_order_at_a_sprint_keeps_riders_who_left() -> None:
    assert put_back_in_order([D, A], [A, B, C, D], {B, C}) == [D, B, C, A]
    assert put_back_in_order([A], [A, B, C, D], {D}) == [A, D]
