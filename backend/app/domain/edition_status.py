from collections.abc import Collection, Iterable
from enum import StrEnum
from itertools import takewhile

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


def count_public_stages(stage_states: Iterable[StageState]) -> int:
    """How many stages public standings count: official ones without a break (STG-4)."""
    return len(list(takewhile(lambda state: state is StageState.OFFICIAL, stage_states)))
