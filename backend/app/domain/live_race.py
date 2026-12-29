"""What viewers see during a stage, worked out from the groups on the road."""

from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from enum import StrEnum

from app.domain.classifications import RiderTime, with_gaps
from app.domain.simulator import RoadGroup

TOP_TEN = 10


class GroupKind(StrEnum):
    BREAKAWAY = "breakaway"
    CHASERS = "chasers"
    PELOTON = "peloton"
    DROPPED = "dropped"


@dataclass(frozen=True)
class RiderGap:
    position: int
    entry_id: int
    gap_seconds: int


def group_kinds(groups: Sequence[RoadGroup]) -> list[GroupKind]:
    """The largest group is the peloton, the first one if two are equal (LIVE-13)."""
    sizes = [len(group.entry_ids) for group in groups]
    peloton = sizes.index(max(sizes)) if sizes else 0

    def kind(index: int) -> GroupKind:
        if index == peloton:
            return GroupKind.PELOTON
        if index > peloton:
            return GroupKind.DROPPED
        return GroupKind.BREAKAWAY if index == 0 else GroupKind.CHASERS

    return [kind(index) for index in range(len(groups))]


def kilometres_reached(
    groups: Iterable[RoadGroup], abandons: Mapping[int, float]
) -> dict[int, float]:
    """How far each rider has come: where their group is, or where they left the race."""
    on_the_road = {entry_id: group.kilometre for group in groups for entry_id in group.entry_ids}
    return on_the_road | dict(abandons)


def road_order(groups: Iterable[RoadGroup]) -> list[RiderGap]:
    """Everyone from first to last. Riders in one group have the same gap (LIVE-8)."""
    in_order = [(entry_id, group.gap_seconds) for group in groups for entry_id in group.entry_ids]
    return [RiderGap(position, *rider) for position, rider in enumerate(in_order, start=1)]


def virtual_general_classification(
    official: Sequence[RiderTime], order: Sequence[RiderGap]
) -> list[RiderGap]:
    """The official classification plus the gaps on the road (LIVE-9)."""
    official_rows = {row.entry_id: (row.gap_seconds, row.position) for row in official}

    def ranking(rider: RiderGap) -> tuple[int, int]:
        # Before the first official result all riders are level, in the order on the road.
        official_gap, official_position = official_rows.get(rider.entry_id, (0, 0))
        return official_gap + rider.gap_seconds, official_position

    ranked = with_gaps((rider.entry_id, ranking(rider)[0]) for rider in sorted(order, key=ranking))
    return [RiderGap(position, entry_id, gap) for position, entry_id, _, gap in ranked]
