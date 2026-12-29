from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy.orm import Session

from app.domain.live_race import RiderGap
from app.domain.stage_results import gaps_to_winner
from app.domain.types import StageState
from app.models import Stage
from app.services.editions import find_stage
from app.services.live_stage import (
    LiveRace,
    find_live_race,
    find_top_ten,
    find_virtual_general,
)
from app.services.stage_control import find_start_problem
from app.services.standings import result_data


@dataclass(frozen=True)
class StageOverview:
    stage: Stage
    # Until the result is official, nobody sees it here.
    is_official: bool
    # Seconds behind the winner, by entry.
    gaps: Mapping[int, int]
    # Why a scheduled stage cannot start yet.
    start_problem: str | None
    live_race: LiveRace | None
    virtual_general: Sequence[RiderGap]
    top_ten: Sequence[RiderGap]


def find_stage_overview(session: Session, stage_id: int, now: datetime) -> StageOverview:
    stage = find_stage(session, stage_id)
    is_scheduled = stage.state is StageState.SCHEDULED
    live_race = find_live_race(session, stage, now)
    return StageOverview(
        stage=stage,
        is_official=stage.state is StageState.OFFICIAL,
        gaps=gaps_to_winner(result_data(stage)),
        start_problem=find_start_problem(session, stage) if is_scheduled else None,
        live_race=live_race,
        virtual_general=find_virtual_general(session, stage, live_race) if live_race else [],
        top_ten=find_top_ten(stage, live_race),
    )
