"""What a correction by a commissaire does to a stage result or to the order at a waypoint."""

from collections.abc import Collection, Iterable, Sequence
from dataclasses import replace

from app.domain.stage_results import (
    InvalidFinishOrderError,
    StageResultData,
    check_finish_order,
    finishers_in_order,
    move_up,
)
from app.domain.types import ResultStatus


def correct_result(
    results: Sequence[StageResultData], corrected: StageResultData
) -> list[StageResultData]:
    """Replace the result of one rider and move the others (RES-5).

    A finisher without a position is placed by time, as close to the old place as possible.
    Raises an error if the new order breaks RES-4.
    """
    old = next(result for result in results if result.entry_id == corrected.entry_id)
    others = [result for result in results if result.entry_id != corrected.entry_id]
    if corrected.status is ResultStatus.FINISHED and corrected.position is None:
        corrected = replace(
            corrected, position=closest_position(others, corrected.time_seconds, old.position)
        )
    new_results = [*move_up(others, free_position=corrected.position), corrected]
    check_finish_order(new_results)
    return new_results


def closest_position(
    others: Iterable[StageResultData], time_seconds: int, old_position: int | None
) -> int:
    """The place closest to the old one that fits the time. Without an old one, the last."""
    times = [result.time_seconds for result in finishers_in_order(others)]
    first = 1 + sum(time < time_seconds for time in times)
    last = 1 + sum(time <= time_seconds for time in times)
    return last if old_position is None else min(max(old_position, first), last)


def put_back(
    results: Sequence[StageResultData], left_out: Iterable[StageResultData]
) -> list[StageResultData]:
    """Add riders who do not count, in their old order, near their old places (RES-8).

    Their results are kept, because they count again if the earlier stage is corrected back.
    """
    complete = list(results)
    for result in left_out:
        complete = correct_result([*complete, result], replace(result, position=None))
    return complete


def move_in_order(entry_ids: Sequence[int], entry_id: int, position: int | None) -> list[int]:
    """Give a rider a new place at a sprint or climb, or take them out. The others move."""
    order = [other for other in entry_ids if other != entry_id]
    if position is not None:
        if not 1 <= position <= len(order) + 1:
            raise InvalidFinishOrderError(f"The place must be between 1 and {len(order) + 1}.")
        order.insert(position - 1, entry_id)
    return order


def put_back_in_order(
    order: Sequence[int], old_order: Sequence[int], left_out: Collection[int]
) -> list[int]:
    """The same for the order at a sprint or climb."""
    complete = list(order)
    for index, entry_id in enumerate(old_order):
        if entry_id in left_out:
            complete.insert(index, entry_id)
    return complete
