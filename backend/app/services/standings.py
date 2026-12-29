from collections.abc import Mapping
from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.domain.classifications import (
    Classifications,
    EditionData,
    EntryData,
    RiderTime,
    StageData,
    calculate_classifications,
    general_classification,
)
from app.domain.edition_status import count_public_stages
from app.domain.stage_results import finishers_in_order, gaps_to_winner
from app.domain.types import RaceType
from app.models import Edition, Stage
from app.services.editions import find_edition
from app.services.errors import NotFoundError
from app.services.results import load_results


@dataclass(frozen=True)
class Standings:
    edition: Edition
    # Zero before the first official result.
    after_stage: int
    classifications: Classifications


@dataclass(frozen=True)
class RacePlaces:
    """Public places in a whole race, by entry and by team."""

    after_stage: int
    # In the general classification, or in the result of a one-day race.
    riders: Mapping[int, int]
    # In the team classification, which a one-day race does not have (CLS-4).
    teams: Mapping[int, int]


def find_standings(session: Session, edition_id: int, after_stage: int | None) -> Standings:
    """Public standings after the given stage, or after the last one that counts."""
    edition = find_edition(session, edition_id)
    public_stages = count_public_stages(stage.state for stage in edition.stages)
    if after_stage is None:
        after_stage = public_stages
    elif after_stage > public_stages:
        raise NotFoundError("There are no official standings after this stage.")

    classifications = calculate_classifications(load_edition_data(session, edition, after_stage))
    if classifications is None:
        raise NotFoundError("A one-day race has no classifications.")
    return Standings(edition, after_stage, classifications)


def find_race_places(session: Session, edition: Edition) -> RacePlaces:
    after_stage = count_public_stages(stage.state for stage in edition.stages)
    data = load_edition_data(session, edition, after_stage)
    classifications = calculate_classifications(data)
    if classifications is None:
        riders = {
            result.entry_id: result.position
            for stage in data.stages
            for result in finishers_in_order(stage.results)
        }
        return RacePlaces(after_stage, riders, teams={})
    return RacePlaces(
        after_stage,
        riders={row.entry_id: row.position for row in classifications.general},
        teams={row.team_id: row.position for row in classifications.team},
    )


def standings_after_each_stage(session: Session, edition: Edition) -> list[Mapping[int, RiderTime]]:
    """The general classification after every stage that counts, by entry.

    A one-day race has only its result, so that takes its place (CLS-4).
    """
    after_stage = count_public_stages(stage.state for stage in edition.stages)
    stages = load_edition_data(session, edition, after_stage).stages
    if edition.race.type is RaceType.ONE_DAY:
        rankings = [result_times(stage) for stage in stages]
    else:
        rankings = [general_classification(stages[:count]) for count in range(1, after_stage + 1)]
    return [{row.entry_id: row for row in ranking} for ranking in rankings]


def result_times(stage: StageData) -> tuple[RiderTime, ...]:
    gaps = gaps_to_winner(stage.results)
    return tuple(
        RiderTime(result.position, result.entry_id, result.time_seconds, gaps[result.entry_id])
        for result in finishers_in_order(stage.results)
    )


def load_edition_data(
    session: Session, edition: Edition, stage_count: int, confirmed: Stage | None = None
) -> EditionData:
    """The first stages of a race. All of them must be official, or be the confirmed one."""
    results = load_results(session, edition, confirmed)
    return EditionData(
        race_type=edition.race.type,
        year=edition.year,
        entries=tuple(
            EntryData(entry.id, entry.team_id, entry.rider.birth_date.year)
            for entry in edition.entries
        ),
        stages=tuple(results[stage.id] for stage in edition.stages[:stage_count]),
    )
