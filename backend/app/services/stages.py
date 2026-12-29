from collections.abc import Mapping
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.domain.stage_results import gaps_to_winner
from app.domain.types import StageState
from app.models import Stage
from app.services.editions import find_edition
from app.services.errors import NotFoundError
from app.services.standings import stage_data


@dataclass(frozen=True)
class StageOverview:
    stage: Stage
    # Until the result is official, nobody sees it here.
    is_official: bool
    # Seconds behind the winner, by entry.
    gaps: Mapping[int, int]


def find_stage_overview(session: Session, stage_id: int) -> StageOverview:
    stage = session.get(Stage, stage_id)
    if stage is None:
        raise NotFoundError("This stage does not exist.")
    find_edition(session, stage.edition_id)
    return StageOverview(
        stage=stage,
        is_official=stage.state is StageState.OFFICIAL,
        gaps=gaps_to_winner(stage_data(stage).results),
    )
