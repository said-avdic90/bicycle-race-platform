from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.api.dependencies import CurrentTime, DatabaseSession, finish_stages, require
from app.api.schemas import (
    EditionOutline,
    EditionSummary,
    GapRow,
    RaceProgress,
    WaypointSummary,
    gap_rows,
    outline_edition,
    race_progress,
    summarise_edition,
    summarise_entries,
)
from app.domain.permissions import Permission
from app.services.home import ActiveEdition, find_home

router = APIRouter(dependencies=[Depends(require(Permission.SEE_HOME)), Depends(finish_stages)])


class ActiveEditionSummary(EditionSummary):
    # The sprints and climbs of the next stage, to draw its profile.
    waypoints: list[WaypointSummary]
    # Empty unless a stage is live.
    progress: RaceProgress | None
    # The order on the road, or the unofficial result after the finish.
    top_ten: list[GapRow]


class Home(BaseModel):
    active: list[ActiveEditionSummary]
    upcoming: list[EditionOutline]


@router.get("/home")
def get_home(session: DatabaseSession, now: CurrentTime) -> Home:
    home = find_home(session, now)
    return Home(
        active=[summarise_active(active) for active in home.active],
        upcoming=[outline_edition(edition) for edition in home.upcoming],
    )


def summarise_active(active: ActiveEdition) -> ActiveEditionSummary:
    return ActiveEditionSummary(
        **summarise_edition(active.edition).model_dump(),
        waypoints=[WaypointSummary.model_validate(waypoint) for waypoint in active.stage.waypoints],
        progress=race_progress(active.live_race) if active.live_race else None,
        # The start list is read only when there is something to show from it.
        top_ten=gap_rows(active.top_ten, summarise_entries(active.edition))
        if active.top_ten
        else [],
    )
