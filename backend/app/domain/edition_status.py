from collections.abc import Collection
from enum import StrEnum

from app.domain.types import StageState


class EditionStatus(StrEnum):
    UPCOMING = "upcoming"
    ACTIVE = "active"
    FINISHED = "finished"


def find_edition_status(stage_states: Collection[StageState]) -> EditionStatus:
    """The status of a published edition (RACE-10)."""
    if all(state is StageState.SCHEDULED for state in stage_states):
        return EditionStatus.UPCOMING
    if all(state is StageState.OFFICIAL for state in stage_states):
        return EditionStatus.FINISHED
    return EditionStatus.ACTIVE
