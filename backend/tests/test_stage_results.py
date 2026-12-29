import pytest

from app.domain.stage_results import (
    FinishGroup,
    InvalidFinishOrderError,
    StageResultData,
    check_finish_order,
    move_up,
    results_of_groups,
)
from app.domain.types import ResultStatus

A, B, C, D = 1, 2, 3, 4


def finished(entry_id: int, position: int, time_seconds: int) -> StageResultData:
    return StageResultData(entry_id, ResultStatus.FINISHED, position, time_seconds)


def test_RES_2_same_group_same_time() -> None:
    results = results_of_groups(
        [
            FinishGroup(time_seconds=14_405, entry_ids=(C, D)),
            FinishGroup(time_seconds=14_400, entry_ids=(B, A)),
        ]
    )

    assert results == [
        finished(B, 1, 14_400),
        finished(A, 2, 14_400),
        finished(C, 3, 14_405),
        finished(D, 4, 14_405),
    ]


def test_RES_4_valid_order_is_accepted() -> None:
    check_finish_order(
        [
            finished(B, 2, 14_400),
            finished(A, 1, 14_400),
            finished(C, 3, 14_405),
            StageResultData(D, ResultStatus.DNF),
        ]
    )


@pytest.mark.parametrize("positions", [(1, 1, 2), (1, 2, 4), (2, 3, 4)])
def test_RES_4_repeated_or_missing_positions_are_rejected(positions: tuple[int, int, int]) -> None:
    results = [
        finished(entry_id, position, 14_400)
        for entry_id, position in zip((A, B, C), positions, strict=True)
    ]

    with pytest.raises(InvalidFinishOrderError, match="no repeats or missing numbers"):
        check_finish_order(results)


def test_RES_4_rider_cannot_be_ahead_of_a_faster_one() -> None:
    with pytest.raises(InvalidFinishOrderError, match="faster time"):
        check_finish_order([finished(A, 1, 14_401), finished(B, 2, 14_400)])


@pytest.mark.parametrize(
    "status", [ResultStatus.DNS, ResultStatus.DNF, ResultStatus.OTL, ResultStatus.DSQ]
)
def test_RES_5_everyone_behind_moves_up(status: ResultStatus) -> None:
    results = [
        finished(A, 1, 14_400),
        StageResultData(B, status),
        finished(C, 3, 14_405),
        finished(D, 4, 14_410),
    ]

    assert move_up(results) == [
        finished(A, 1, 14_400),
        StageResultData(B, status),
        finished(C, 2, 14_405),
        finished(D, 3, 14_410),
    ]
