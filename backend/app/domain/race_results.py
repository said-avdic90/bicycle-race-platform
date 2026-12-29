"""Which results of a race count, stage by stage."""

from collections.abc import Collection, Iterable
from dataclasses import dataclass, replace

from app.domain.classifications import StageData
from app.domain.stage_results import move_up


@dataclass(frozen=True)
class RiddenStage:
    data: StageData
    # Riders who did not finish it, according to its last official result.
    left_the_race: Collection[int]


def results_that_count(stages: Iterable[RiddenStage]) -> list[StageData]:
    """Leave out riders who did not finish an earlier stage, in the order of the stages (RES-8).

    Only official results do that. While a stage is reopened its last official one still counts,
    because the new one is not public.
    """
    left_the_race: set[int] = set()
    counted = []
    for stage in stages:
        data = leave_out(stage.data, left_the_race)
        counted.append(data)
        left_the_race.update(stage.left_the_race)
    return counted


def leave_out(stage: StageData, entry_ids: Collection[int]) -> StageData:
    """The stage as if these riders had not taken part. Everyone behind them moves up."""
    return StageData(
        results=tuple(
            move_up([result for result in stage.results if result.entry_id not in entry_ids])
        ),
        waypoints=tuple(
            replace(
                waypoint,
                entry_ids=tuple(
                    entry_id for entry_id in waypoint.entry_ids if entry_id not in entry_ids
                ),
            )
            for waypoint in stage.waypoints
        ),
    )
