"""The simulator makes up the race, so these tests check what must hold on every stage."""

from collections import Counter
from dataclasses import replace
from functools import cache
from itertools import pairwise
from statistics import mean

import pytest

from app.domain.rider_abilities import Starter
from app.domain.simulator import (
    StageSnapshot,
    final_snapshot,
    last_finish_seconds,
    take_snapshot,
)
from app.domain.stage_results import check_finish_order
from app.domain.stage_script import (
    GROUP_GAP_SECONDS,
    PlannedWaypoint,
    StagePlan,
    StageScript,
    write_script,
)
from app.domain.types import ResultStatus, RiderType, StageType, WaypointKind

SPRINT_ID, CLIMB_ID = 1, 2
WAYPOINTS = (
    PlannedWaypoint(SPRINT_ID, WaypointKind.SPRINT, None, 45.0),
    PlannedWaypoint(CLIMB_ID, WaypointKind.CLIMB, 1, 100.0),
)
STAGES = [
    StagePlan(seed, stage_type, distance_km=140.0, waypoints=WAYPOINTS)
    for stage_type in StageType
    for seed in (1, 2, 3)
]
every_stage = pytest.mark.parametrize("plan", STAGES, ids=lambda plan: f"{plan.type}-{plan.seed}")


def starters(count: int = 64) -> list[Starter]:
    types = list(RiderType)
    return [Starter(100 + i, i, types[i % len(types)]) for i in range(count)]


def finish_seconds(script: StageScript) -> int:
    return max(track[-1] for track in script.passing_seconds.values())


@cache
def snapshots(plan: StagePlan) -> list[StageSnapshot]:
    """The whole stage, one snapshot every two minutes of race time."""
    script = write_script(plan, starters())
    return [
        take_snapshot(script, race_seconds, abandons={})
        for race_seconds in range(0, finish_seconds(script) + 120, 120)
    ]


def riders_on_the_road(snapshot: StageSnapshot) -> list[int]:
    return [entry_id for group in snapshot.groups for entry_id in group.entry_ids]


@every_stage
def test_LIVE_12_same_stage_plays_out_the_same_way(plan: StagePlan) -> None:
    script = write_script(plan, starters())
    other_order = write_script(plan, starters()[::-1])

    assert write_script(plan, starters()) == script
    assert other_order.passing_seconds == script.passing_seconds


def test_other_stages_play_out_differently() -> None:
    first, second = (write_script(plan, starters()) for plan in STAGES[:2])

    assert first.orders[-1] != second.orders[-1]


def test_everyone_starts_together_in_the_order_of_the_start_list() -> None:
    snapshot = take_snapshot(write_script(STAGES[0], starters()), 0, abandons={})

    assert len(snapshot.groups) == 1
    assert (snapshot.groups[0].kilometre, snapshot.groups[0].gap_seconds) == (0.0, 0)
    assert riders_on_the_road(snapshot) == [starter.entry_id for starter in starters()]
    assert snapshot.results == ()


@every_stage
def test_riders_only_move_forward(plan: StagePlan) -> None:
    script = write_script(plan, starters())

    for track in script.passing_seconds.values():
        assert all(earlier < later for earlier, later in pairwise(track))
    leaders = [snapshot.groups[0].kilometre for snapshot in snapshots(plan)]
    assert leaders == sorted(leaders)


@every_stage
def test_RES_3_groups_follow_each_other_with_growing_gaps(plan: StagePlan) -> None:
    for snapshot in snapshots(plan):
        gaps = [group.gap_seconds for group in snapshot.groups]
        kilometres = [group.kilometre for group in snapshot.groups]

        assert gaps[0] == 0
        assert all(ahead < behind for ahead, behind in pairwise(gaps))
        assert kilometres == sorted(kilometres, reverse=True)
        assert sorted(riders_on_the_road(snapshot)) == [one.entry_id for one in starters()]


@every_stage
def test_LIVE_2_waypoint_order_grows_as_riders_pass(plan: StagePlan) -> None:
    assert snapshots(plan)[0].waypoint_orders == {SPRINT_ID: (), CLIMB_ID: ()}

    for earlier, later in pairwise(snapshots(plan)):
        for waypoint_id, order in earlier.waypoint_orders.items():
            assert later.waypoint_orders[waypoint_id][: len(order)] == order
    assert {len(order) for order in later.waypoint_orders.values()} == {64}


@every_stage
def test_RES_4_result_grows_from_the_first_to_the_last_finisher(plan: StagePlan) -> None:
    for earlier, later in pairwise(snapshots(plan)):
        check_finish_order(later.results)
        assert later.results[: len(earlier.results)] == earlier.results
    assert len(later.results) == 64


@every_stage
def test_RES_2_different_finish_times_mean_different_groups(plan: StagePlan) -> None:
    script = write_script(plan, starters())
    final = take_snapshot(script, finish_seconds(script), abandons={})

    times = sorted({result.time_seconds for result in final.results})
    assert all(later - earlier >= GROUP_GAP_SECONDS for earlier, later in pairwise(times))
    assert len(final.groups) == len(times)


@every_stage
def test_stage_is_over_when_the_last_rider_finishes(plan: StagePlan) -> None:
    script = write_script(plan, starters())
    last = finish_seconds(script)

    assert len(take_snapshot(script, last - 1, abandons={}).results) < len(starters())
    assert len(take_snapshot(script, last, abandons={}).results) == len(starters())


@pytest.mark.parametrize("stage_type", list(StageType))
def test_nobody_rides_impossibly_fast_between_close_waypoints(stage_type: StageType) -> None:
    waypoints = (
        PlannedWaypoint(1, WaypointKind.CLIMB, 1, 100.0),
        PlannedWaypoint(2, WaypointKind.SPRINT, None, 132.0),
        PlannedWaypoint(3, WaypointKind.SPRINT, None, 132.1),
    )
    script = write_script(StagePlan(1, stage_type, 140.0, waypoints), starters())

    for track in script.passing_seconds.values():
        for (start_km, end_km), (start, end) in zip(
            pairwise(script.checkpoints_km), pairwise(track), strict=True
        ):
            # 90 km/h is 40 seconds per kilometre.
            assert end - start >= (end_km - start_km) * 40


def test_140_km_take_between_three_and_five_hours() -> None:
    for plan in STAGES:
        assert 3 * 3_600 < finish_seconds(write_script(plan, starters())) < 5 * 3_600


@every_stage
def test_LIVE_6_abandon_removes_the_rider_and_nobody_else(plan: StagePlan) -> None:
    script = write_script(plan, starters())
    race_seconds = finish_seconds(script)
    left = 110

    everyone = take_snapshot(script, race_seconds, abandons={})
    without = take_snapshot(script, race_seconds, abandons={left: 60.0})

    assert riders_on_the_road(without) == [
        entry_id for entry_id in riders_on_the_road(everyone) if entry_id != left
    ]
    times = {result.entry_id: result.time_seconds for result in everyone.results}
    assert {result.entry_id: result.time_seconds for result in without.results} == {
        entry_id: seconds for entry_id, seconds in times.items() if entry_id != left
    }
    check_finish_order(without.results)


def test_LIVE_6_rider_keeps_only_waypoints_passed_before_the_abandon() -> None:
    script = write_script(STAGES[0], starters())
    left = script.waypoint_orders[SPRINT_ID][0]

    snapshot = take_snapshot(script, finish_seconds(script), abandons={left: 60.0})

    assert snapshot.waypoint_orders[SPRINT_ID] == script.waypoint_orders[SPRINT_ID]
    assert snapshot.waypoint_orders[CLIMB_ID] == tuple(
        entry_id for entry_id in script.waypoint_orders[CLIMB_ID] if entry_id != left
    )


def test_LIVE_6_stage_ends_when_the_only_rider_still_on_the_road_abandons() -> None:
    script = write_script(STAGES[-1], starters())
    last = script.orders[-1][-1]
    race_seconds = finish_seconds(script) - 1

    assert last_finish_seconds(script, abandons={}) > race_seconds
    assert last_finish_seconds(script, abandons={last: 139.0}) <= race_seconds


def test_LIVE_6_last_riders_keep_a_climb_passed_after_the_others_finished() -> None:
    climb = PlannedWaypoint(CLIMB_ID, WaypointKind.CLIMB, 1, 139.9)
    script = write_script(replace(STAGES[-1], waypoints=(climb,)), starters())
    last_seconds = finish_seconds(script)
    abandons = {
        entry_id: climb.kilometre
        for entry_id, track in script.passing_seconds.items()
        if track[-1] == last_seconds
    }
    checkpoint = script.checkpoints_km.index(climb.kilometre)
    others_finished = last_finish_seconds(script, abandons)
    # Without this, the test would prove nothing.
    assert all(
        script.passing_seconds[entry_id][checkpoint] > others_finished for entry_id in abandons
    )

    snapshot = final_snapshot(script, abandons)

    assert snapshot.waypoint_orders[CLIMB_ID] == script.waypoint_orders[CLIMB_ID]
    assert len(snapshot.results) == len(script.passing_seconds) - len(abandons)


@pytest.mark.parametrize(
    ("stage_type", "strongest"),
    [
        (StageType.FLAT, RiderType.SPRINTER),
        (StageType.HILLY, RiderType.ALL_ROUNDER),
        (StageType.MOUNTAIN, RiderType.CLIMBER),
    ],
)
def test_LIVE_11_type_decides_who_usually_wins(stage_type: StageType, strongest: RiderType) -> None:
    type_of = {starter.entry_id: starter.rider_type for starter in starters()}
    winners = Counter(
        type_of[write_script(StagePlan(seed, stage_type, 140.0), starters()).orders[-1][0]]
        for seed in range(40)
    )

    assert winners.most_common(1)[0][0] is strongest


@pytest.mark.parametrize(
    ("waypoint_id", "strongest"),
    [(SPRINT_ID, RiderType.SPRINTER), (CLIMB_ID, RiderType.CLIMBER)],
)
def test_LIVE_11_type_decides_the_order_at_sprints_and_climbs(
    waypoint_id: int, strongest: RiderType
) -> None:
    places: dict[RiderType, list[int]] = {rider_type: [] for rider_type in RiderType}
    type_of = {starter.entry_id: starter.rider_type for starter in starters()}
    for seed in range(10):
        script = write_script(StagePlan(seed, StageType.FLAT, 140.0, WAYPOINTS), starters())
        for place, entry_id in enumerate(script.waypoint_orders[waypoint_id], start=1):
            places[type_of[entry_id]].append(place)

    assert min(places, key=lambda rider_type: mean(places[rider_type])) is strongest


def test_RES_7_simulator_only_reports_finishers() -> None:
    for plan in STAGES:
        script = write_script(plan, starters())
        final = take_snapshot(script, finish_seconds(script), abandons={})
        assert {result.status for result in final.results} == {ResultStatus.FINISHED}


@pytest.mark.parametrize("count", [1, 2, 3, 5])
def test_small_start_lists_work(count: int) -> None:
    for plan in STAGES:
        script = write_script(plan, starters(count))
        final = take_snapshot(script, finish_seconds(script), abandons={})
        assert len(final.results) == count


def test_stage_without_riders_left_is_over() -> None:
    script = write_script(STAGES[0], starters(1))

    snapshot = take_snapshot(script, 60, abandons={100: 0.5})

    assert (snapshot.groups, snapshot.results) == ((), ())
    assert last_finish_seconds(script, abandons={100: 0.5}) == 0


@pytest.mark.parametrize("stage_type", list(StageType))
def test_short_stage_with_waypoints_in_unusual_places_works(stage_type: StageType) -> None:
    waypoints = (
        PlannedWaypoint(1, WaypointKind.CLIMB, 1, 0.1),
        PlannedWaypoint(2, WaypointKind.SPRINT, None, 6.0),
        PlannedWaypoint(3, WaypointKind.CLIMB, 3, 6.0),
        PlannedWaypoint(4, WaypointKind.CLIMB, 2, 9.9),
    )
    script = write_script(StagePlan(1, stage_type, 10.0, waypoints), starters())

    for track in script.passing_seconds.values():
        assert all(earlier < later for earlier, later in pairwise(track))
    final = take_snapshot(script, finish_seconds(script), abandons={})
    check_finish_order(final.results)
    assert {len(order) for order in final.waypoint_orders.values()} == {64}
