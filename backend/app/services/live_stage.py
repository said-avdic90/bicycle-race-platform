from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy.orm import Session

from app.domain.classifications import calculate_classifications
from app.domain.live_race import (
    TOP_TEN,
    GroupKind,
    RiderGap,
    group_kinds,
    road_order,
    virtual_general_classification,
)
from app.domain.simulator import RoadGroup, take_snapshot
from app.domain.stage_results import finishers_in_order, gaps_to_winner
from app.domain.types import StageState
from app.models import Stage
from app.services.results import load_results
from app.services.simulation import find_abandons, write_stage_script
from app.services.stage_control import stage_clock
from app.services.standings import load_edition_data

# The distance covered in this time gives the speed of the race.
SPEED_SAMPLE_SECONDS = 10


@dataclass(frozen=True)
class LiveRace:
    groups: Sequence[RoadGroup]
    kinds: Sequence[GroupKind]
    order: Sequence[RiderGap]
    # Where the first rider is, and how far they ride in one second of real time.
    kilometre: float
    kilometres_per_second: float


def find_live_race(session: Session, stage: Stage, now: datetime) -> LiveRace | None:
    """Where everyone is now, or nothing if nobody is riding."""
    if stage.state is not StageState.LIVE:
        return None
    script = write_stage_script(session, stage)
    abandons = find_abandons(session, stage)
    clock = stage_clock(stage)
    race_seconds = clock.race_seconds(now)
    sample_seconds = SPEED_SAMPLE_SECONDS * clock.speed if clock.started_at else 0

    groups = take_snapshot(script, race_seconds, abandons).groups
    if not groups:
        # The last riders have just abandoned, and the next request ends the stage.
        return None
    later_groups = take_snapshot(script, race_seconds + sample_seconds, abandons).groups
    kilometre = groups[0].kilometre
    return LiveRace(
        groups=groups,
        kinds=group_kinds(groups),
        order=road_order(groups),
        kilometre=kilometre,
        kilometres_per_second=(later_groups[0].kilometre - kilometre) / SPEED_SAMPLE_SECONDS,
    )


def find_top_ten(session: Session, stage: Stage, live_race: LiveRace | None) -> Sequence[RiderGap]:
    """The order on the road, and after the finish the unofficial result (LIVE-8)."""
    if live_race:
        return live_race.order[:TOP_TEN]
    if stage.state is not StageState.PROVISIONAL:
        return []
    results = load_results(session, stage.edition)[stage.id].results
    gaps = gaps_to_winner(results)
    return [
        RiderGap(result.position, result.entry_id, gaps[result.entry_id])
        for result in finishers_in_order(results)[:TOP_TEN]
    ]


def find_virtual_general(session: Session, stage: Stage, live_race: LiveRace) -> Sequence[RiderGap]:
    """Empty in a one-day race, which has no classifications (CLS-4)."""
    earlier_stages = load_edition_data(session, stage.edition, stage.number - 1)
    classifications = calculate_classifications(earlier_stages)
    if classifications is None:
        return []
    return virtual_general_classification(classifications.general, live_race.order)
