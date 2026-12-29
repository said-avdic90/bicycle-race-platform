"""Expected values are worked out by hand from the tables in BUSINESS_RULES.md, section 6."""

import pytest

from app.domain.classifications import (
    Classifications,
    EditionData,
    EntryData,
    RiderPoints,
    RiderTime,
    StageData,
    TeamTime,
    WaypointData,
    calculate_classifications,
)
from app.domain.scoring import (
    CLIMB_POINTS_BY_CATEGORY,
    FINISH_BONUS_SECONDS,
    FINISH_POINTS,
    SPRINT_BONUS_SECONDS,
    SPRINT_POINTS,
)
from app.domain.stage_results import StageResultData, move_up
from app.domain.types import RaceType, ResultStatus, WaypointKind

YEAR = 2026
A, B, C, D, E, F = range(1, 7)


def stage(
    *finishers: tuple[int, int],
    out: dict[int, ResultStatus] | None = None,
    waypoints: tuple[WaypointData, ...] = (),
) -> StageData:
    """A stage from pairs of a rider and a time, in the order they finished."""
    finished = [
        StageResultData(entry_id, ResultStatus.FINISHED, position, time_seconds)
        for position, (entry_id, time_seconds) in enumerate(finishers, start=1)
    ]
    others = [StageResultData(entry_id, status) for entry_id, status in (out or {}).items()]
    return StageData(results=(*finished, *others), waypoints=waypoints)


def same_time(*entry_ids: int) -> list[tuple[int, int]]:
    return [(entry_id, 1_000) for entry_id in entry_ids]


def sprint(*entry_ids: int) -> WaypointData:
    return WaypointData(WaypointKind.SPRINT, None, entry_ids)


def climb(category: int, *entry_ids: int) -> WaypointData:
    return WaypointData(WaypointKind.CLIMB, category, entry_ids)


def classify(
    *stages: StageData,
    teams: dict[int, tuple[int, ...]] | None = None,
    birth_years: dict[int, int] | None = None,
) -> Classifications:
    team_of = {entry_id: team for team, members in (teams or {}).items() for entry_id in members}
    entry_ids = {result.entry_id for one in stages for result in one.results}
    entries = tuple(
        EntryData(entry_id, team_of.get(entry_id, 0), (birth_years or {}).get(entry_id, 1990))
        for entry_id in sorted(entry_ids)
    )
    result = calculate_classifications(EditionData(RaceType.MULTI_STAGE, YEAR, entries, stages))
    assert result is not None
    return result


def order(rows: tuple[RiderTime, ...] | tuple[RiderPoints, ...]) -> list[int]:
    return [row.entry_id for row in rows]


def points(rows: tuple[RiderPoints, ...]) -> dict[int, int]:
    return {row.entry_id: row.points for row in rows}


def test_example_from_the_business_rules() -> None:
    result = classify(stage((A, 14_400), (B, 14_400), (C, 14_405)))

    assert result.general == (
        RiderTime(position=1, entry_id=A, time_seconds=14_390, gap_seconds=0),
        RiderTime(position=2, entry_id=B, time_seconds=14_394, gap_seconds=4),
        RiderTime(position=3, entry_id=C, time_seconds=14_401, gap_seconds=11),
    )


def test_general_adds_all_stages_and_the_leader_can_change() -> None:
    # A: 1000 - 10 + 1100 - 6 = 2084. B: 1020 - 6 + 1050 - 10 = 2054.
    result = classify(stage((A, 1_000), (B, 1_020)), stage((B, 1_050), (A, 1_100)))

    assert result.general == (RiderTime(1, B, 2_054, 0), RiderTime(2, A, 2_084, 30))


def test_sprint_gives_time_bonuses_and_a_climb_does_not() -> None:
    # Finish bonuses 10, 6, 4 and sprint bonuses 1, 2, 3.
    result = classify(
        stage((A, 1_000), (B, 1_000), (C, 1_000), waypoints=(sprint(C, B, A), climb(1, C, B, A)))
    )

    assert [(row.entry_id, row.time_seconds) for row in result.general] == [
        (A, 989),
        (B, 992),
        (C, 993),
    ]


def test_RES_3_gap_is_never_negative() -> None:
    # B wins the stage, but bonuses put A ahead: A 1000 - 6 - 3 - 3 = 988, B 1000 - 10 = 990.
    result = classify(stage((B, 1_000), (A, 1_000), waypoints=(sprint(A), sprint(A))))

    assert [(row.entry_id, row.gap_seconds) for row in result.general] == [(A, 0), (B, 2)]


def test_RES_5_points_and_bonuses_follow_the_new_positions() -> None:
    before = stage((A, 14_400), (B, 14_400), (C, 14_405))
    disqualified = StageResultData(A, ResultStatus.DSQ)
    after = StageData(results=tuple(move_up([disqualified, *before.results[1:]])))

    result = classify(after)

    # B is now first: 14400 - 10. C is second: 14405 - 6.
    assert result.general == (RiderTime(1, B, 14_390, 0), RiderTime(2, C, 14_399, 9))
    assert points(result.points) == {B: 20, C: 17}


def test_RES_6_disqualification_does_not_change_the_order_at_a_sprint() -> None:
    result = classify(
        stage((B, 1_000), (C, 1_000), out={A: ResultStatus.DSQ}, waypoints=(sprint(A, B, C),))
    )

    # B keeps second place at the sprint: 20 + 6. C keeps third: 17 + 4.
    assert points(result.points) == {B: 26, C: 21}


@pytest.mark.parametrize(
    "status", [ResultStatus.DNS, ResultStatus.DNF, ResultStatus.OTL, ResultStatus.DSQ]
)
def test_CLS_2_rider_who_missed_a_stage_leaves_individual_classifications(
    status: ResultStatus,
) -> None:
    result = classify(
        stage((A, 1_000), (B, 1_000), waypoints=(climb(1, A, B),)),
        stage((B, 1_000), out={A: status}),
        birth_years={A: 2004, B: 2004},
    )

    for classification in (result.general, result.points, result.mountains, result.youth):
        assert order(classification) == [B]


def test_CLS_3_earlier_results_of_a_rider_who_left_still_count_for_others() -> None:
    result = classify(
        stage((A, 1_000), (B, 1_000)),
        stage((B, 1_000), out={A: ResultStatus.DNF}),
    )

    # A keeps the win on stage 1, so B stays second there: 17 + 20 points, 6 + 10 seconds.
    assert points(result.points) == {B: 37}
    assert result.general == (RiderTime(1, B, 1_984, 0),)


def test_CLS_4_one_day_race_has_no_classifications() -> None:
    edition = EditionData(RaceType.ONE_DAY, YEAR, (EntryData(A, 1, 1990),), (stage((A, 1_000)),))

    assert calculate_classifications(edition) is None


def test_classifications_are_empty_before_the_first_stage_counts() -> None:
    assert classify() == Classifications()


def test_CLS_5_points_and_bonuses_match_the_rules() -> None:
    assert FINISH_POINTS == (20, 17, 15, 13, 11, 10, 9, 8, 7, 6)
    assert SPRINT_POINTS == (10, 6, 4, 2, 1)
    assert CLIMB_POINTS_BY_CATEGORY == {1: (10, 8, 6, 4, 2, 1), 2: (5, 3, 2, 1), 3: (2, 1)}
    assert FINISH_BONUS_SECONDS == (10, 6, 4)
    assert SPRINT_BONUS_SECONDS == (3, 2, 1)


def test_points_add_the_finish_and_sprints() -> None:
    result = classify(
        stage((A, 1_000), (B, 1_000), (C, 1_000), waypoints=(sprint(C, A, B), climb(1, B)))
    )

    # A: 20 + 6. C: 15 + 10. B: 17 + 4, and nothing for the climb.
    assert result.points == (RiderPoints(1, A, 26), RiderPoints(2, C, 25), RiderPoints(3, B, 21))


def test_mountains_add_climbs_of_every_category() -> None:
    result = classify(
        stage(
            (A, 1_000),
            (B, 1_000),
            (C, 1_000),
            waypoints=(climb(1, C, B, A), climb(2, B, C), climb(3, B, A), sprint(A)),
        )
    )

    # B: 8 + 5 + 2. C: 10 + 3. A: 6 + 1, and nothing for the sprint or the finish.
    assert result.mountains == (
        RiderPoints(1, B, 15),
        RiderPoints(2, C, 13),
        RiderPoints(3, A, 7),
    )


def test_CLS_6_young_rider_turns_25_or_less_in_the_year_of_the_race() -> None:
    result = classify(
        stage((A, 1_000), (B, 1_000), (C, 1_030)),
        birth_years={A: 2000, B: 2001, C: 2004},
    )

    # A turns 26. B: 1000 - 6 leads, and C: 1030 - 4 is measured against B.
    assert result.youth == (RiderTime(1, B, 994, 0), RiderTime(2, C, 1_026, 32))


def test_CLS_7_team_time_is_the_three_best_times_of_each_stage() -> None:
    result = classify(
        stage((11, 100), (21, 105), (13, 110), (22, 115), (14, 120), (23, 125), (12, 130)),
        stage(
            *((21, 190), (12, 200), (13, 210), (22, 215), (14, 220), (23, 225)),
            out={11: ResultStatus.DNF},
        ),
        teams={1: (11, 12, 13, 14), 2: (21, 22, 23)},
    )

    # Team 1: 100 + 110 + 120 from riders 11, 13 and 14. Rider 11 leaves, and 12 now counts:
    # 200 + 210 + 220.
    # Team 2: 105 + 115 + 125, then 190 + 215 + 225. No bonuses are taken off.
    assert result.team == (TeamTime(1, 1, 960, 0), TeamTime(2, 2, 975, 15))


def test_CLS_8_team_with_fewer_than_three_finishers_leaves_the_classification() -> None:
    result = classify(
        stage(*same_time(A, B, C, D, E, F)),
        stage(*same_time(A, B, D, E, F), out={C: ResultStatus.DNF}),
        teams={1: (A, B, C), 2: (D, E, F)},
    )

    assert [row.team_id for row in result.team] == [2]


def test_CLS_9_only_riders_with_points_are_listed() -> None:
    result = classify(stage(*same_time(*range(1, 13)), waypoints=(climb(3, 12, 11, 10),)))

    assert points(result.points) == dict(
        zip(range(1, 11), (20, 17, 15, 13, 11, 10, 9, 8, 7, 6), strict=True)
    )
    assert points(result.mountains) == {12: 2, 11: 1}


def test_TIE_1_general_lower_sum_of_stage_positions() -> None:
    # D and E have the same time and no bonuses. D: 4 + 6 = 10. E: 5 + 4 = 9.
    result = classify(stage(*same_time(A, B, C, D, E, F)), stage(*same_time(A, B, C, E, F, D)))

    assert order(result.general) == [A, B, C, E, D, F]


def test_TIE_1_general_better_position_on_the_last_stage() -> None:
    # D: 4 + 5. E: 5 + 4. The sums are equal, and E was better on the last stage.
    result = classify(stage(*same_time(A, B, C, D, E)), stage(*same_time(A, B, C, E, D)))

    assert order(result.general) == [A, B, C, E, D]


def test_TIE_1_youth_follows_the_same_tie_breaks() -> None:
    result = classify(
        stage(*same_time(A, B, C, D, E)),
        stage(*same_time(A, B, C, E, D)),
        birth_years={D: 2004, E: 2004},
    )

    assert order(result.youth) == [E, D]


def test_TIE_1_points_more_stage_wins() -> None:
    x, y = 20, 19
    result = classify(
        stage(*same_time(x, 1, 2, y, 3, 4, 5, 6, 7, 8)),
        stage(*same_time(1, 2, 3, y, 4, 5, 6, 7, 8), (x, 1_060)),
    )

    # x: 20 + 6 with one win. y: 13 + 13 without a win, although y is ahead overall.
    assert points(result.points)[x] == points(result.points)[y] == 26
    assert order(result.general).index(y) < order(result.general).index(x)
    assert order(result.points).index(x) < order(result.points).index(y)


def test_TIE_1_points_better_place_in_general() -> None:
    result = classify(
        stage(*same_time(A, B, C, D, E)), stage(*same_time(A, B, C), (E, 1_000), (D, 1_010))
    )

    # D: 13 + 11. E: 11 + 13. Neither has won a stage, and E is ahead overall.
    assert points(result.points)[D] == points(result.points)[E] == 24
    assert order(result.points) == [A, B, C, E, D]


def test_TIE_1_mountains_more_first_places_on_category_1_climbs() -> None:
    result = classify(
        stage((A, 1_000), (B, 1_000), waypoints=(climb(1, B, A), climb(2, A, B))),
    )

    # A: 8 + 5. B: 10 + 3. A is ahead overall, but B was first on the hardest climb.
    assert result.mountains == (RiderPoints(1, B, 13), RiderPoints(2, A, 13))


def test_TIE_1_mountains_better_place_in_general() -> None:
    result = classify(
        stage((B, 1_000), (A, 1_000), waypoints=(climb(3, A), climb(3, B))),
    )

    assert result.mountains == (RiderPoints(1, B, 2), RiderPoints(2, A, 2))


def test_TIE_1_team_more_stage_wins() -> None:
    result = classify(
        stage(*same_time(D, A, B, C, E, F)),
        stage(*same_time(E, A, B, C, D, F)),
        teams={1: (A, B, C), 2: (D, E, F)},
    )

    # Both teams have 6000. A leads overall with 12 bonus seconds, but team 2 won both stages.
    assert result.general[0].entry_id == A
    assert result.team == (TeamTime(1, 2, 6_000, 0), TeamTime(2, 1, 6_000, 0))


def test_TIE_1_team_best_placed_rider_in_general() -> None:
    lone_winner = 9
    result = classify(
        stage(*same_time(lone_winner, D, A, B, C, E, F)),
        teams={1: (A, B, C), 2: (D, E, F), 3: (lone_winner,)},
    )

    assert [row.team_id for row in result.team] == [2, 1]


def test_TIE_2_win_of_a_rider_who_later_left_counts_for_the_team() -> None:
    left, lone_winner = 8, 9
    result = classify(
        stage(*same_time(left, A, B, C, D, E, F, lone_winner)),
        stage(*same_time(lone_winner, A, B, C, D, E, F), out={left: ResultStatus.DNF}),
        teams={1: (A, B, C), 2: (D, E, F, left), 3: (lone_winner,)},
    )

    # Both teams have 6000. A is the best placed overall, but team 2 won stage 1.
    assert result.general[0].entry_id == A
    assert [row.team_id for row in result.team] == [2, 1]
