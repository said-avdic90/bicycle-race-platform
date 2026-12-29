"""How a stage unfolds: when every rider passes every checkpoint, decided before the start.

The script depends only on the stage and its riders (LIVE-12). A breakaway forms early, hard
parts of the stage drop the weaker riders, and the chase usually catches the breakaway.
"""

from collections.abc import Callable, Mapping, Sequence
from dataclasses import dataclass
from random import Random

from app.domain.rider_abilities import Starter, luck, stage_strength, waypoint_strength
from app.domain.types import StageType, WaypointKind

SECONDS_PER_KM = {StageType.FLAT: 84, StageType.HILLY: 87, StageType.MOUNTAIN: 90}
CLIMB_SECONDS_PER_KM = 160
FASTEST_SECONDS_PER_KM = 45

# Hard parts of a stage. The weight says how much of the damage each one does.
CLIMB_LENGTH_KM = {1: 12.0, 2: 7.0, 3: 3.0}
CLIMB_WEIGHT = {1: 4.0, 2: 2.0, 3: 1.0}
FINALE_LENGTH_KM = 8.0
FINALE_WEIGHT = 2.0

# Seconds lost by the finish: factor * (strength behind the best rider - free) ** power.
MOUNTAIN_LOSS = (45, 0.0, 1.8)
HILLY_LOSS = (35, 0.4, 1.8)
# On a flat stage strength decides only the sprint. A few riders lose time through bad luck.
FLAT_BAD_LUCK_CHANCE = 0.06
FLAT_BAD_LUCK_SECONDS = (15, 90)

# Riders this close at a checkpoint ride together. Groups are smaller in the finale.
GROUP_WIDTH_SECONDS = 25
FINALE_GROUP_WIDTH_SECONDS = 4
# Two groups are never closer than this at a checkpoint.
GROUP_GAP_SECONDS = 3

# Checkpoints added between the waypoints, as parts of the distance.
EXTRA_CHECKPOINTS = (0.04, 0.15, 0.3, 0.45, 0.6, 0.72, 0.82, 0.9, 0.96)
MIN_SEGMENT_KM = 3.0

BREAKAWAY_RIDERS = (3, 6)
BREAKAWAY_MAX_SHARE = 0.25
FAVOURITES_SHARE = 0.25
BREAKAWAY_START, BREAKAWAY_PEAK = 0.04, 0.45
BREAKAWAY_CAUGHT = (0.86, 0.96)
BREAKAWAY_LEAD_SECONDS = (120, 300)
BREAKAWAY_WIN_CHANCE = {StageType.FLAT: 0.1, StageType.HILLY: 0.3, StageType.MOUNTAIN: 0.25}
BREAKAWAY_WINNING_LEAD_SECONDS = (15, 70)


@dataclass(frozen=True)
class PlannedWaypoint:
    id: int
    kind: WaypointKind
    category: int | None
    kilometre: float


@dataclass(frozen=True)
class StagePlan:
    # The same seed always gives the same stage.
    seed: int
    type: StageType
    distance_km: float
    waypoints: tuple[PlannedWaypoint, ...] = ()


@dataclass(frozen=True)
class StageScript:
    checkpoints_km: tuple[float, ...]
    # Race time in seconds at each checkpoint, by entry.
    passing_seconds: dict[int, tuple[int, ...]]
    # Entries from first to last at each checkpoint. The last one is the finish.
    orders: tuple[tuple[int, ...], ...]
    waypoints: tuple[PlannedWaypoint, ...]
    # Entries from first to last, by waypoint.
    waypoint_orders: dict[int, tuple[int, ...]]


@dataclass(frozen=True)
class HardPart:
    start_km: float
    end_km: float
    weight: float


@dataclass(frozen=True)
class Breakaway:
    entry_ids: frozenset[int]
    # The lead over the main group, as points of kilometre and seconds.
    lead: tuple[tuple[float, float], ...]
    wins: bool


def write_script(plan: StagePlan, starters: Sequence[Starter]) -> StageScript:
    hard_parts = plan_hard_parts(plan)
    checkpoints = plan_checkpoints(plan, hard_parts)
    passing_seconds = plan_passing_seconds(
        checkpoints,
        main_group_seconds=plan_main_group(plan, checkpoints, hard_parts),
        delay=plan_delays(plan, starters, hard_parts),
        entry_ids=[starter.entry_id for starter in starters],
    )

    def order_at(kilometre: float, strength: Callable[[Starter], float]) -> tuple[int, ...]:
        index = checkpoints.index(kilometre)
        ranked = sorted(
            starters, key=lambda one: (passing_seconds[one.entry_id][index], -strength(one))
        )
        return tuple(starter.entry_id for starter in ranked)

    waypoint_orders = {
        waypoint.id: order_at(
            waypoint.kilometre,
            lambda one, waypoint=waypoint: (
                waypoint_strength(one, waypoint.kind, plan.seed)
                + luck(one, plan.seed, f"waypoint {waypoint.id}")
            ),
        )
        for waypoint in plan.waypoints
    }
    orders = {
        kilometre: order_at(kilometre, lambda one, km=kilometre: luck(one, plan.seed, km))
        for kilometre in checkpoints[1:-1]
    }
    orders |= {waypoint.kilometre: waypoint_orders[waypoint.id] for waypoint in plan.waypoints}
    orders[0.0] = tuple(starter.entry_id for starter in starters)
    orders[plan.distance_km] = order_at(
        plan.distance_km,
        lambda one: stage_strength(one, plan.type, plan.seed) + luck(one, plan.seed, "finish"),
    )
    return StageScript(
        checkpoints_km=checkpoints,
        passing_seconds=passing_seconds,
        orders=tuple(orders[kilometre] for kilometre in checkpoints),
        waypoints=plan.waypoints,
        waypoint_orders=waypoint_orders,
    )


def plan_hard_parts(plan: StagePlan) -> list[HardPart]:
    climbs = [
        HardPart(
            start_km=max(waypoint.kilometre - CLIMB_LENGTH_KM[waypoint.category], 0.0),
            end_km=waypoint.kilometre,
            weight=CLIMB_WEIGHT[waypoint.category],
        )
        for waypoint in plan.waypoints
        if waypoint.category is not None
    ]
    finale_start = max(plan.distance_km - FINALE_LENGTH_KM, 0.0)
    return [*climbs, HardPart(finale_start, plan.distance_km, FINALE_WEIGHT)]


def plan_checkpoints(plan: StagePlan, hard_parts: Sequence[HardPart]) -> tuple[float, ...]:
    chosen = {0.0, plan.distance_km, *(waypoint.kilometre for waypoint in plan.waypoints)}
    extra = (round(plan.distance_km * part, 1) for part in EXTRA_CHECKPOINTS)
    for kilometre in (*(part.start_km for part in hard_parts), *extra):
        if all(abs(kilometre - other) >= MIN_SEGMENT_KM for other in chosen):
            chosen.add(kilometre)
    return tuple(sorted(chosen))


def plan_main_group(
    plan: StagePlan, checkpoints: Sequence[float], hard_parts: Sequence[HardPart]
) -> list[float]:
    """The race time of the main group at each checkpoint. Climbs are slower."""
    climbs = hard_parts[:-1]
    seconds = [0.0]
    for start_km, end_km in zip(checkpoints, checkpoints[1:], strict=False):
        middle = (start_km + end_km) / 2
        is_climb = any(climb.start_km <= middle <= climb.end_km for climb in climbs)
        pace = CLIMB_SECONDS_PER_KM if is_climb else SECONDS_PER_KM[plan.type]
        seconds.append(seconds[-1] + (end_km - start_km) * pace)
    return seconds


def plan_delays(
    plan: StagePlan, starters: Sequence[Starter], hard_parts: Sequence[HardPart]
) -> Callable[[int, float], float]:
    """How far behind the main group a rider is at a kilometre. Negative means ahead of it."""
    strengths = {one.entry_id: stage_strength(one, plan.type, plan.seed) for one in starters}
    lost_seconds = plan_lost_seconds(plan, strengths)
    breakaway = plan_breakaway(plan, strengths)
    peak_km = plan.distance_km * BREAKAWAY_PEAK
    # A winning breakaway is judged by its own best rider, not by the favourites behind it.
    head_start = min((lost_seconds[one] for one in breakaway.entry_ids), default=0.0)

    def delay(entry_id: int, kilometre: float) -> float:
        dropped = lost_seconds[entry_id] * damage_done(hard_parts, kilometre)
        if entry_id not in breakaway.entry_ids:
            return dropped
        if breakaway.wins:
            dropped = (lost_seconds[entry_id] - head_start) * damage_done(hard_parts, kilometre)
        tiredness = max(kilometre - peak_km, 0.0) / (plan.distance_km - peak_km)
        return dropped * tiredness - interpolate(breakaway.lead, kilometre)

    return delay


def plan_lost_seconds(plan: StagePlan, strengths: Mapping[int, float]) -> dict[int, float]:
    if plan.type is StageType.FLAT:
        chance = Random(f"stage {plan.seed} bad luck")
        return {
            entry_id: float(chance.randint(*FLAT_BAD_LUCK_SECONDS))
            if chance.random() < FLAT_BAD_LUCK_CHANCE
            else 0.0
            for entry_id in sorted(strengths)
        }
    factor, free, power = MOUNTAIN_LOSS if plan.type is StageType.MOUNTAIN else HILLY_LOSS
    best = max(strengths.values(), default=0.0)
    return {
        entry_id: factor * max(best - strength - free, 0.0) ** power
        for entry_id, strength in strengths.items()
    }


def plan_breakaway(plan: StagePlan, strengths: Mapping[int, float]) -> Breakaway:
    """Riders outside the favourites who attack early."""
    chance = Random(f"stage {plan.seed} breakaway")
    by_strength = sorted(strengths, key=strengths.__getitem__, reverse=True)
    others = by_strength[round(len(by_strength) * FAVOURITES_SHARE) :]
    size = min(chance.randint(*BREAKAWAY_RIDERS), int(len(by_strength) * BREAKAWAY_MAX_SHARE))

    wins = chance.random() < BREAKAWAY_WIN_CHANCE[plan.type]
    if wins:
        end = (plan.distance_km, chance.uniform(*BREAKAWAY_WINNING_LEAD_SECONDS))
    else:
        end = (plan.distance_km * chance.uniform(*BREAKAWAY_CAUGHT), 0.0)
    return Breakaway(
        entry_ids=frozenset(chance.sample(others, size)),
        lead=(
            (plan.distance_km * BREAKAWAY_START, 0.0),
            (plan.distance_km * BREAKAWAY_PEAK, chance.uniform(*BREAKAWAY_LEAD_SECONDS)),
            end,
        ),
        wins=wins,
    )


def damage_done(hard_parts: Sequence[HardPart], kilometre: float) -> float:
    """From 0 at the start to 1 at the finish. It grows only on the hard parts."""
    done = sum(
        part.weight * interpolate(((part.start_km, 0.0), (part.end_km, 1.0)), kilometre)
        for part in hard_parts
    )
    return done / sum(part.weight for part in hard_parts)


def interpolate(points: Sequence[tuple[float, float]], x: float) -> float:
    """The value on the line through the points. Outside them it stays at the nearest one."""
    if x <= points[0][0]:
        return points[0][1]
    for (x1, y1), (x2, y2) in zip(points, points[1:], strict=False):
        if x <= x2:
            return y1 + (y2 - y1) * (x - x1) / (x2 - x1)
    return points[-1][1]


def plan_passing_seconds(
    checkpoints: Sequence[float],
    main_group_seconds: Sequence[float],
    delay: Callable[[int, float], float],
    entry_ids: Sequence[int],
) -> dict[int, tuple[int, ...]]:
    passing = {entry_id: [0] for entry_id in entry_ids}
    for index in range(1, len(checkpoints)):
        fastest = (checkpoints[index] - checkpoints[index - 1]) * FASTEST_SECONDS_PER_KM
        wanted = {
            entry_id: max(
                main_group_seconds[index] + delay(entry_id, checkpoints[index]),
                seconds[-1] + fastest,
            )
            for entry_id, seconds in passing.items()
        }
        in_finale = checkpoints[index] > checkpoints[-1] - FINALE_LENGTH_KM
        width = FINALE_GROUP_WIDTH_SECONDS if in_finale else GROUP_WIDTH_SECONDS
        for entry_id, seconds in form_groups(wanted, width).items():
            passing[entry_id].append(seconds)
    return {entry_id: tuple(seconds) for entry_id, seconds in passing.items()}


def form_groups(wanted_seconds: Mapping[int, float], width: int) -> dict[int, int]:
    """Give riders who are close to each other one time, which is the time of the slowest."""
    groups: list[list[int]] = []
    first = last = 0
    seconds = {entry_id: round(value) + 1 for entry_id, value in wanted_seconds.items()}
    for entry_id in sorted(seconds, key=seconds.__getitem__):
        current = seconds[entry_id]
        if groups and (current - first <= width or current - last < GROUP_GAP_SECONDS):
            groups[-1].append(entry_id)
        else:
            groups.append([entry_id])
            first = current
        last = current
    return {entry_id: seconds[group[-1]] for group in groups for entry_id in group}
