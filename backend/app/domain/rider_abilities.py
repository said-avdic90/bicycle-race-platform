"""How strong a rider is on a given stage, from their type, talent, form and luck (LIVE-11)."""

from dataclasses import dataclass
from random import Random

from app.domain.types import RiderType, StageType, WaypointKind

# One unit is roughly the difference between two riders of the same type.
SPRINT_STRENGTH = {RiderType.SPRINTER: 3.0, RiderType.ALL_ROUNDER: 1.0, RiderType.CLIMBER: 0.0}
HILLY_STRENGTH = {RiderType.SPRINTER: 0.3, RiderType.ALL_ROUNDER: 2.8, RiderType.CLIMBER: 0.8}
CLIMB_STRENGTH = {RiderType.SPRINTER: -2.5, RiderType.ALL_ROUNDER: 2.2, RiderType.CLIMBER: 3.0}

TALENT_WEIGHT = 0.6
FORM_WEIGHT = 0.4
LUCK_WEIGHT = 0.4


@dataclass(frozen=True)
class Starter:
    entry_id: int
    rider_id: int
    rider_type: RiderType


def stage_strength(starter: Starter, stage_type: StageType, seed: int) -> float:
    strength_by_type = {
        StageType.FLAT: SPRINT_STRENGTH,
        StageType.HILLY: HILLY_STRENGTH,
        StageType.MOUNTAIN: CLIMB_STRENGTH,
    }[stage_type]
    return strength_by_type[starter.rider_type] + talent_and_form(starter, seed)


def waypoint_strength(starter: Starter, kind: WaypointKind, seed: int) -> float:
    strength_by_type = SPRINT_STRENGTH if kind is WaypointKind.SPRINT else CLIMB_STRENGTH
    return strength_by_type[starter.rider_type] + talent_and_form(starter, seed)


def talent_and_form(starter: Starter, seed: int) -> float:
    # Talent stays with the rider on every stage. Form is different on each one.
    talent = Random(f"rider {starter.rider_id}").gauss()
    form = Random(f"stage {seed} rider {starter.rider_id}").gauss()
    return talent * TALENT_WEIGHT + form * FORM_WEIGHT


def luck(starter: Starter, seed: int, moment: object) -> float:
    return Random(f"stage {seed} rider {starter.rider_id} at {moment}").gauss() * LUCK_WEIGHT
