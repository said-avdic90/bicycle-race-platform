"""What a timing system would report at a given race time (LIVE-2)."""

from bisect import bisect_right
from collections.abc import Collection, Iterator, Mapping, Sequence
from dataclasses import dataclass
from itertools import groupby
from math import floor

from app.domain.stage_results import FinishGroup, StageResultData, results_of_groups
from app.domain.stage_script import GROUP_GAP_SECONDS, StageScript, interpolate

# When a rider passes each checkpoint, in seconds of race time.
Track = tuple[int, ...]


@dataclass(frozen=True)
class RoadGroup:
    kilometre: float
    gap_seconds: int
    # In the order on the road.
    entry_ids: tuple[int, ...]


@dataclass(frozen=True)
class StageSnapshot:
    # From first to last. Riders who finished are included, at the kilometre of the finish.
    groups: tuple[RoadGroup, ...]
    # Riders who passed each waypoint so far, from first to last.
    waypoint_orders: dict[int, tuple[int, ...]]
    # Riders who finished so far.
    results: tuple[StageResultData, ...]
    is_over: bool


def take_snapshot(
    script: StageScript, race_seconds: int, abandons: Mapping[int, float]
) -> StageSnapshot:
    """Abandons give the kilometre at which each entry left the race (LIVE-6)."""
    riding = {
        entry_id: track
        for entry_id, track in script.passing_seconds.items()
        if entry_id not in abandons
    }
    results = results_so_far(script, riding, race_seconds)
    return StageSnapshot(
        groups=tuple(find_groups(script, riding, race_seconds)),
        waypoint_orders=waypoint_orders_so_far(script, race_seconds, abandons),
        results=results,
        is_over=len(results) == len(riding),
    )


def last_finish_seconds(script: StageScript, abandons: Mapping[int, float]) -> int:
    """The race time at which the stage is over."""
    finishes = (
        track[-1] for entry_id, track in script.passing_seconds.items() if entry_id not in abandons
    )
    return max(finishes, default=0)


def final_snapshot(script: StageScript, abandons: Mapping[int, float]) -> StageSnapshot:
    """The end of the stage for everyone."""
    # A rider who abandoned may have passed a sprint or climb after the last finish.
    return take_snapshot(script, last_finish_seconds(script, abandons={}), abandons)


def results_so_far(
    script: StageScript, riding: Mapping[int, Track], race_seconds: int
) -> tuple[StageResultData, ...]:
    finished = [
        entry_id
        for entry_id in script.orders[-1]
        if entry_id in riding and riding[entry_id][-1] <= race_seconds
    ]
    groups = groupby(finished, key=lambda entry_id: riding[entry_id][-1])
    return tuple(results_of_groups(FinishGroup(time, tuple(group)) for time, group in groups))


def waypoint_orders_so_far(
    script: StageScript, race_seconds: int, abandons: Mapping[int, float]
) -> dict[int, tuple[int, ...]]:
    orders = {}
    for waypoint in script.waypoints:
        checkpoint = script.checkpoints_km.index(waypoint.kilometre)
        orders[waypoint.id] = tuple(
            entry_id
            for entry_id in script.waypoint_orders[waypoint.id]
            if script.passing_seconds[entry_id][checkpoint] <= race_seconds
            and waypoint.kilometre <= abandons.get(entry_id, script.checkpoints_km[-1])
        )
    return orders


def find_groups(
    script: StageScript, riding: Mapping[int, Track], race_seconds: int
) -> Iterator[RoadGroup]:
    tracks = set(riding.values())
    kilometres = {track: kilometre_at(script, track, race_seconds) for track in tracks}
    gaps = {
        track: gap_to_first(script, tracks, track, kilometres[track], race_seconds)
        for track in tracks
    }

    def place(entry_id: int) -> tuple[float, int]:
        # Riders who are level keep the order in which they passed the last checkpoint.
        checkpoint = bisect_right(riding[entry_id], race_seconds) - 1
        return gaps[riding[entry_id]], script.orders[checkpoint].index(entry_id)

    members: list[int] = []
    for entry_id in sorted(riding, key=place):
        if members and gaps[riding[entry_id]] - gaps[riding[members[-1]]] >= GROUP_GAP_SECONDS:
            yield road_group(members, riding, kilometres, gaps)
            members = []
        members.append(entry_id)
    if members:
        yield road_group(members, riding, kilometres, gaps)


def road_group(
    members: Sequence[int],
    riding: Mapping[int, Track],
    kilometres: Mapping[Track, float],
    gaps: Mapping[Track, float],
) -> RoadGroup:
    first = riding[members[0]]
    return RoadGroup(
        # Rounded down, so nobody is shown at the finish before they cross the line.
        kilometre=floor(kilometres[first] * 10) / 10,
        gap_seconds=floor(gaps[first]),
        entry_ids=tuple(members),
    )


def kilometre_at(script: StageScript, track: Track, race_seconds: int) -> float:
    return interpolate(tuple(zip(track, script.checkpoints_km, strict=True)), race_seconds)


def gap_to_first(
    script: StageScript,
    tracks: Collection[Track],
    track: Track,
    kilometre: float,
    race_seconds: int,
) -> float:
    """How long after the first rider this one reached the kilometre where they are now."""
    first = min(
        interpolate(tuple(zip(script.checkpoints_km, other, strict=True)), kilometre)
        for other in tracks
    )
    # Rounding hides the tiny errors of decimal arithmetic.
    return max(round(min(race_seconds, track[-1]) - first, 3), 0.0)
