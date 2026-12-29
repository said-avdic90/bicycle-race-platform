import pytest

from app.domain.classifications import RiderTime
from app.domain.live_race import (
    GroupKind,
    RiderGap,
    group_kinds,
    road_order,
    virtual_general_classification,
)
from app.domain.simulator import RoadGroup

BREAKAWAY, CHASERS = GroupKind.BREAKAWAY, GroupKind.CHASERS
PELOTON, DROPPED = GroupKind.PELOTON, GroupKind.DROPPED
A, B, C = 1, 2, 3


def groups_of(*sizes: int) -> list[RoadGroup]:
    return [RoadGroup(50.0, 10 * index, tuple(range(size))) for index, size in enumerate(sizes)]


@pytest.mark.parametrize(
    ("sizes", "expected"),
    [
        ((60,), [PELOTON]),
        ((2, 1, 38, 7, 1), [BREAKAWAY, CHASERS, PELOTON, DROPPED, DROPPED]),
        ((38, 7), [PELOTON, DROPPED]),
        ((1, 5, 5), [BREAKAWAY, PELOTON, DROPPED]),
        ((), []),
    ],
)
def test_LIVE_13_largest_group_is_the_peloton(
    sizes: tuple[int, ...], expected: list[GroupKind]
) -> None:
    assert group_kinds(groups_of(*sizes)) == expected


def test_LIVE_8_riders_in_one_group_have_the_same_gap() -> None:
    groups = [RoadGroup(98.0, 0, (C, A)), RoadGroup(97.1, 135, (B,))]

    assert road_order(groups) == [RiderGap(1, C, 0), RiderGap(2, A, 0), RiderGap(3, B, 135)]


def test_LIVE_9_virtual_general_adds_the_gaps_on_the_road() -> None:
    official = [RiderTime(1, A, 9_000, 0), RiderTime(2, B, 9_010, 10), RiderTime(3, C, 9_030, 30)]
    order = [RiderGap(1, C, 0), RiderGap(2, B, 5), RiderGap(3, A, 25)]

    # B has 10 + 5 = 15 seconds, A has 0 + 25 = 25 and C has 30 + 0 = 30.
    assert virtual_general_classification(official, order) == [
        RiderGap(1, B, 0),
        RiderGap(2, A, 10),
        RiderGap(3, C, 15),
    ]


def test_LIVE_9_level_riders_keep_their_official_order() -> None:
    official = [RiderTime(1, A, 9_000, 0), RiderTime(2, B, 9_010, 10)]
    order = [RiderGap(1, B, 0), RiderGap(2, A, 10)]

    assert virtual_general_classification(official, order) == [
        RiderGap(1, A, 0),
        RiderGap(2, B, 0),
    ]


def test_LIVE_9_first_stage_starts_with_everyone_level() -> None:
    order = [RiderGap(1, B, 0), RiderGap(2, A, 0), RiderGap(3, C, 40)]

    assert virtual_general_classification([], order) == order


def test_LIVE_9_rider_who_is_not_on_the_road_is_left_out() -> None:
    official = [RiderTime(1, A, 9_000, 0), RiderTime(2, B, 9_010, 10)]

    assert virtual_general_classification(official, [RiderGap(1, B, 0)]) == [RiderGap(1, B, 0)]
