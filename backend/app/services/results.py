"""The saved results of a race. Everything that shows or counts a result reads it here."""

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.domain.classifications import StageData, WaypointData
from app.domain.race_results import RiddenStage, entry_ids_of, results_that_count
from app.domain.stage_results import StageResultData
from app.domain.types import ResultStatus, StageState
from app.models import Edition, Stage, Waypoint


def load_results(
    session: Session, edition: Edition, confirmed: Stage | None = None
) -> dict[int, StageData]:
    """The results that count on every stage that is over, by stage (RES-8).

    With a confirmed stage, they are what they would be if that stage were official.
    """
    stages = session.scalars(
        select(Stage)
        .where(
            Stage.edition_id == edition.id,
            Stage.state.in_((StageState.PROVISIONAL, StageState.OFFICIAL)),
        )
        .order_by(Stage.number)
        .options(
            selectinload(Stage.results),
            selectinload(Stage.waypoints).selectinload(Waypoint.results),
        )
    ).all()
    counted = results_that_count(
        (
            RiddenStage(
                saved_results(stage),
                left_the_race=find_riders_who_left(
                    stage, is_official=stage.state is StageState.OFFICIAL or stage is confirmed
                ),
            )
            for stage in stages
        ),
        start_list={entry.id for entry in edition.entries},
    )
    return {stage.id: data for stage, data in zip(stages, counted, strict=True)}


def find_riders_who_left(stage: Stage, *, is_official: bool) -> set[int]:
    return {
        result.entry_id
        for result in stage.results
        if (result.status is not ResultStatus.FINISHED if is_official else result.was_out)
    }


def find_absent_riders(stage: Stage, counted: StageData) -> set[int]:
    """Riders who did not ride the stage and only have a status there (RES-9)."""
    return entry_ids_of(counted) - entry_ids_of(saved_results(stage))


def load_official_results(session: Session, edition: Edition) -> list[tuple[Stage, StageData]]:
    """What the public sees, in the order of the stages."""
    results = load_results(session, edition)
    return [
        (stage, results[stage.id]) for stage in edition.stages if stage.state is StageState.OFFICIAL
    ]


def saved_results(stage: Stage) -> StageData:
    """Everything that was saved, also for riders who no longer count."""
    return StageData(
        results=tuple(
            StageResultData(result.entry_id, result.status, result.position, result.time_seconds)
            for result in stage.results
        ),
        waypoints=tuple(
            WaypointData(
                waypoint.kind,
                waypoint.category,
                tuple(result.entry_id for result in waypoint.results),
            )
            for waypoint in stage.waypoints
        ),
    )
