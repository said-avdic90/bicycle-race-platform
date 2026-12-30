from collections.abc import Sequence
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy.orm import Session

from app.domain.edition_status import EditionStatus
from app.domain.live_race import RiderGap
from app.domain.types import StageState
from app.models import Edition, Stage
from app.services.editions import WITH_WAYPOINTS, find_edition, find_published_editions
from app.services.live_stage import LiveRace, find_live_race, find_top_ten


@dataclass(frozen=True)
class ActiveEdition:
    edition: Edition
    # The first one without an official result.
    stage: Stage
    live_race: LiveRace | None
    top_ten: Sequence[RiderGap]


@dataclass(frozen=True)
class HomeEditions:
    active: Sequence[ActiveEdition]
    upcoming: Sequence[Edition]


def find_home(session: Session, now: datetime) -> HomeEditions:
    editions = find_published_editions(session, WITH_WAYPOINTS)
    return HomeEditions(
        active=[
            follow_edition(session, edition, now) for edition in editions[EditionStatus.ACTIVE]
        ],
        upcoming=editions[EditionStatus.UPCOMING],
    )


def follow_edition(session: Session, edition: Edition, now: datetime) -> ActiveEdition:
    # An active race always has a stage without an official result (RACE-10).
    stage = next(stage for stage in edition.stages if stage.state is not StageState.OFFICIAL)
    if stage.state is StageState.SCHEDULED:
        return ActiveEdition(edition, stage, live_race=None, top_ten=[])

    find_edition(session, edition.id)
    live_race = find_live_race(session, stage, now)
    return ActiveEdition(edition, stage, live_race, find_top_ten(session, stage, live_race))
