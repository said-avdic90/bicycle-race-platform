"""What the confirmation of a result will do to the general classification (COR-4)."""

from collections.abc import Sequence
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.domain.classifications import RiderTime, calculate_classifications
from app.domain.edition_status import count_public_stages
from app.domain.types import StageState
from app.models import Edition, Stage
from app.services.decisions import find_provisional_result
from app.services.errors import NotFoundError
from app.services.standings import load_edition_data


@dataclass(frozen=True)
class Preview:
    edition: Edition
    # How many stages the public standings count now, and after the confirmation.
    stages_before: int
    stages_after: int
    general_before: Sequence[RiderTime]
    general_after: Sequence[RiderTime]


def find_preview(session: Session, stage_id: int) -> Preview:
    stage = find_provisional_result(session, stage_id).stage
    edition = stage.edition
    stages_before = count_public_stages(other.state for other in edition.stages)
    stages_after = count_public_stages(
        StageState.OFFICIAL if other is stage else other.state for other in edition.stages
    )
    return Preview(
        edition=edition,
        stages_before=stages_before,
        stages_after=stages_after,
        general_before=general_after(session, edition, stages_before),
        general_after=general_after(session, edition, stages_after, confirmed=stage),
    )


def general_after(
    session: Session, edition: Edition, stage_count: int, confirmed: Stage | None = None
) -> Sequence[RiderTime]:
    data = load_edition_data(session, edition, stage_count, confirmed)
    classifications = calculate_classifications(data)
    if classifications is None:
        raise NotFoundError("A one-day race has no classifications.")
    return classifications.general
