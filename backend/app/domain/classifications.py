"""The five classifications of a multi-stage race, calculated from its stage results."""

from collections import Counter
from collections.abc import Callable, Iterable, Iterator, Sequence
from dataclasses import dataclass
from functools import cached_property

from app.domain.scoring import (
    FINISH_BONUS_SECONDS,
    FINISH_POINTS,
    HARDEST_CLIMB_CATEGORY,
    TEAM_RIDERS_COUNTED,
    YOUNG_RIDER_MAX_AGE,
    award,
    climb_points,
    sprint_bonus_seconds,
    sprint_points,
)
from app.domain.stage_results import StageResultData, finishers_in_order
from app.domain.types import RaceType, WaypointKind


@dataclass(frozen=True)
class EntryData:
    id: int
    team_id: int
    birth_year: int


@dataclass(frozen=True)
class WaypointData:
    kind: WaypointKind
    category: int | None
    # The order at the waypoint. It keeps riders who later lose their stage result (RES-6).
    entry_ids: tuple[int, ...]


@dataclass(frozen=True)
class StageData:
    results: tuple[StageResultData, ...]
    waypoints: tuple[WaypointData, ...] = ()

    @cached_property
    def finishers(self) -> dict[int, StageResultData]:
        return {result.entry_id: result for result in finishers_in_order(self.results)}


@dataclass(frozen=True)
class EditionData:
    race_type: RaceType
    year: int
    entries: tuple[EntryData, ...]
    # Only the stages that count, in their order.
    stages: tuple[StageData, ...]


@dataclass(frozen=True)
class RiderTime:
    position: int
    entry_id: int
    time_seconds: int
    gap_seconds: int


@dataclass(frozen=True)
class RiderPoints:
    position: int
    entry_id: int
    points: int


@dataclass(frozen=True)
class TeamTime:
    position: int
    team_id: int
    time_seconds: int
    gap_seconds: int


@dataclass(frozen=True)
class Classifications:
    general: tuple[RiderTime, ...] = ()
    points: tuple[RiderPoints, ...] = ()
    mountains: tuple[RiderPoints, ...] = ()
    youth: tuple[RiderTime, ...] = ()
    team: tuple[TeamTime, ...] = ()


def calculate_classifications(edition: EditionData) -> Classifications | None:
    """Return nothing for a one-day race, which has only its stage result (CLS-4)."""
    if edition.race_type is RaceType.ONE_DAY:
        return None
    if not edition.stages:
        return Classifications()

    general = general_classification(edition.stages)
    return Classifications(
        general=general,
        points=points_classification(edition.stages, general),
        mountains=mountains_classification(edition.stages, general),
        youth=youth_classification(edition, general),
        team=team_classification(edition, general),
    )


def general_classification(stages: Sequence[StageData]) -> tuple[RiderTime, ...]:
    bonus_seconds = total(stages, stage_bonus_seconds)

    def ranking(entry_id: int) -> tuple[int, int, int]:
        results = [stage.finishers[entry_id] for stage in stages]
        time_seconds = sum(result.time_seconds for result in results) - bonus_seconds[entry_id]
        return time_seconds, sum(result.position for result in results), results[-1].position

    rankings = {entry_id: ranking(entry_id) for entry_id in finishers_of_every_stage(stages)}
    order = sorted(rankings, key=rankings.__getitem__)
    return rider_times((entry_id, rankings[entry_id][0]) for entry_id in order)


def youth_classification(
    edition: EditionData, general: Sequence[RiderTime]
) -> tuple[RiderTime, ...]:
    young = {
        entry.id
        for entry in edition.entries
        if edition.year - entry.birth_year <= YOUNG_RIDER_MAX_AGE
    }
    return rider_times((row.entry_id, row.time_seconds) for row in general if row.entry_id in young)


def points_classification(
    stages: Sequence[StageData], general: Sequence[RiderTime]
) -> tuple[RiderPoints, ...]:
    return rider_points(total(stages, stage_points), total(stages, stage_wins), general)


def mountains_classification(
    stages: Sequence[StageData], general: Sequence[RiderTime]
) -> tuple[RiderPoints, ...]:
    return rider_points(total(stages, mountain_points), total(stages, hardest_climb_wins), general)


def team_classification(edition: EditionData, general: Sequence[RiderTime]) -> tuple[TeamTime, ...]:
    wins = total(edition.stages, stage_wins)
    general_positions = {row.entry_id: row.position for row in general}
    # A later correction can leave a team without a rider in the general classification.
    behind_everyone = len(general) + 1

    entry_ids_by_team: dict[int, list[int]] = {}
    for entry in edition.entries:
        entry_ids_by_team.setdefault(entry.team_id, []).append(entry.id)

    rankings: dict[int, tuple[int, int, int]] = {}
    for team_id, entry_ids in entry_ids_by_team.items():
        time_seconds = team_time_seconds(edition.stages, entry_ids)
        if time_seconds is not None:
            team_wins = sum(wins[entry_id] for entry_id in entry_ids)
            best_position = min(
                general_positions.get(entry_id, behind_everyone) for entry_id in entry_ids
            )
            rankings[team_id] = (time_seconds, -team_wins, best_position)

    order = sorted(rankings, key=rankings.__getitem__)
    return tuple(
        TeamTime(*row) for row in with_gaps((team_id, rankings[team_id][0]) for team_id in order)
    )


def team_time_seconds(stages: Sequence[StageData], entry_ids: Sequence[int]) -> int | None:
    """Return nothing if the team had too few finishers on any stage (CLS-8)."""
    time_seconds = 0
    for stage in stages:
        times = sorted(
            stage.finishers[entry_id].time_seconds
            for entry_id in entry_ids
            if entry_id in stage.finishers
        )
        if len(times) < TEAM_RIDERS_COUNTED:
            return None
        time_seconds += sum(times[:TEAM_RIDERS_COUNTED])
    return time_seconds


def finishers_of_every_stage(stages: Sequence[StageData]) -> set[int]:
    return set.intersection(*(set(stage.finishers) for stage in stages))


# What riders collect on one stage, as pairs of a rider and an amount.
Collected = Iterator[tuple[int, int]]


def stage_bonus_seconds(stage: StageData) -> Collected:
    for entry_id, result in stage.finishers.items():
        yield entry_id, award(FINISH_BONUS_SECONDS, result.position)
    for waypoint, position, entry_id in waypoint_places(stage):
        yield entry_id, sprint_bonus_seconds(waypoint.kind, position)


def stage_points(stage: StageData) -> Collected:
    for entry_id, result in stage.finishers.items():
        yield entry_id, award(FINISH_POINTS, result.position)
    for waypoint, position, entry_id in waypoint_places(stage):
        yield entry_id, sprint_points(waypoint.kind, position)


def mountain_points(stage: StageData) -> Collected:
    for waypoint, position, entry_id in waypoint_places(stage):
        yield entry_id, climb_points(waypoint.category, position)


def stage_wins(stage: StageData) -> Collected:
    for entry_id, result in stage.finishers.items():
        yield entry_id, int(result.position == 1)


def hardest_climb_wins(stage: StageData) -> Collected:
    for waypoint, position, entry_id in waypoint_places(stage):
        yield entry_id, int(position == 1 and waypoint.category == HARDEST_CLIMB_CATEGORY)


def waypoint_places(stage: StageData) -> Iterator[tuple[WaypointData, int, int]]:
    for waypoint in stage.waypoints:
        for position, entry_id in enumerate(waypoint.entry_ids, start=1):
            yield waypoint, position, entry_id


def total(stages: Sequence[StageData], collected: Callable[[StageData], Collected]) -> Counter[int]:
    amounts: Counter[int] = Counter()
    for stage in stages:
        for entry_id, amount in collected(stage):
            amounts[entry_id] += amount
    return amounts


def rider_points(
    points: Counter[int], wins: Counter[int], general: Sequence[RiderTime]
) -> tuple[RiderPoints, ...]:
    # The general classification already leaves out riders who missed a stage (CLS-2), and its
    # order is the last tie-break: sorting keeps it for riders who are still level.
    scored = [row.entry_id for row in general if points[row.entry_id] > 0]
    order = sorted(scored, key=lambda entry_id: (-points[entry_id], -wins[entry_id]))
    return tuple(
        RiderPoints(position, entry_id, points[entry_id])
        for position, entry_id in enumerate(order, start=1)
    )


def rider_times(ranked: Iterable[tuple[int, int]]) -> tuple[RiderTime, ...]:
    return tuple(RiderTime(*row) for row in with_gaps(ranked))


def with_gaps(ranked: Iterable[tuple[int, int]]) -> Iterator[tuple[int, int, int, int]]:
    """Add a position and the gap to the leader to pairs of an id and a time (RES-3)."""
    leader_seconds: int | None = None
    for position, (identifier, time_seconds) in enumerate(ranked, start=1):
        if leader_seconds is None:
            leader_seconds = time_seconds
        yield position, identifier, time_seconds, time_seconds - leader_seconds
