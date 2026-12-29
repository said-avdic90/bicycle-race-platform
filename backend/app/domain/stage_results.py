"""The result of one stage: who finished, in which order and with which time."""

from collections.abc import Iterable, Sequence
from dataclasses import dataclass, replace
from itertools import count

from app.domain.types import ResultStatus


class InvalidFinishOrderError(Exception):
    pass


@dataclass(frozen=True)
class StageResultData:
    entry_id: int
    status: ResultStatus
    position: int | None = None
    time_seconds: int | None = None


@dataclass(frozen=True)
class FinishGroup:
    """Riders who crossed the line together, in the order they crossed it."""

    time_seconds: int
    entry_ids: tuple[int, ...]


def finishers_in_order(results: Iterable[StageResultData]) -> list[StageResultData]:
    finished = (result for result in results if result.status is ResultStatus.FINISHED)
    return sorted(finished, key=lambda result: result.position)


def results_of_groups(groups: Iterable[FinishGroup]) -> list[StageResultData]:
    """Give a group one time and every rider their own position (RES-2)."""
    in_order = (
        (entry_id, group.time_seconds)
        for group in sorted(groups, key=lambda group: group.time_seconds)
        for entry_id in group.entry_ids
    )
    return [
        StageResultData(entry_id, ResultStatus.FINISHED, position, time_seconds)
        for position, (entry_id, time_seconds) in enumerate(in_order, start=1)
    ]


def gaps_to_winner(results: Iterable[StageResultData]) -> dict[int, int]:
    """Seconds behind the winner for every rider who finished (RES-3)."""
    finishers = finishers_in_order(results)
    return {
        result.entry_id: result.time_seconds - finishers[0].time_seconds for result in finishers
    }


def move_up(
    results: Sequence[StageResultData], free_position: int | None = None
) -> list[StageResultData]:
    """Fill the places of riders who lost their position (RES-5).

    One position can stay free for a rider who gets it back.
    """
    positions = (position for position in count(1) if position != free_position)
    new_positions = {
        result.entry_id: position
        for result, position in zip(finishers_in_order(results), positions, strict=False)
    }
    return [replace(result, position=new_positions.get(result.entry_id)) for result in results]


def check_finish_order(results: Iterable[StageResultData]) -> None:
    """Raise an error if positions and times do not fit together (RES-4)."""
    finishers = finishers_in_order(results)
    if [result.position for result in finishers] != list(range(1, len(finishers) + 1)):
        raise InvalidFinishOrderError(
            "Positions must start at 1, with no repeats or missing numbers."
        )
    times = [result.time_seconds for result in finishers]
    if times != sorted(times):
        raise InvalidFinishOrderError(
            "A rider cannot be placed ahead of someone with a faster time."
        )
