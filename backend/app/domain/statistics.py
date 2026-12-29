"""Statistics on the profiles of riders and teams."""

from collections.abc import Collection
from dataclasses import dataclass


@dataclass(frozen=True)
class StageStatistics:
    wins: int
    # Empty before the first place on an official stage.
    best_place: int | None


def calculate_stage_statistics(places: Collection[int]) -> StageStatistics:
    return StageStatistics(
        wins=sum(place == 1 for place in places),
        best_place=min(places, default=None),
    )
