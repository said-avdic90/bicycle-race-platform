"""Points, time bonuses and limits. They are the same for every race (CLS-5)."""

from collections.abc import Sequence

from app.domain.types import WaypointKind

FINISH_POINTS = (20, 17, 15, 13, 11, 10, 9, 8, 7, 6)
SPRINT_POINTS = (10, 6, 4, 2, 1)
CLIMB_POINTS_BY_CATEGORY = {
    1: (10, 8, 6, 4, 2, 1),
    2: (5, 3, 2, 1),
    3: (2, 1),
}
HARDEST_CLIMB_CATEGORY = 1

FINISH_BONUS_SECONDS = (10, 6, 4)
SPRINT_BONUS_SECONDS = (3, 2, 1)

MAX_STAGE_KM = 400

YOUNG_RIDER_MAX_AGE = 25
TEAM_RIDERS_COUNTED = 3


def award(scale: Sequence[int], position: int) -> int:
    """What a scale gives for a position. Positions beyond its end get nothing."""
    return scale[position - 1] if position <= len(scale) else 0


def sprint_points(kind: WaypointKind, position: int) -> int:
    return award(SPRINT_POINTS, position) if kind is WaypointKind.SPRINT else 0


def sprint_bonus_seconds(kind: WaypointKind, position: int) -> int:
    return award(SPRINT_BONUS_SECONDS, position) if kind is WaypointKind.SPRINT else 0


def waypoint_points(kind: WaypointKind, category: int | None, position: int) -> int:
    return sprint_points(kind, position) + climb_points(category, position)


def climb_points(category: int | None, position: int) -> int:
    return award(CLIMB_POINTS_BY_CATEGORY[category], position) if category else 0
