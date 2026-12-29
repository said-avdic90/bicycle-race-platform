from datetime import date

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict

from app.api.dependencies import DatabaseSession, require
from app.domain.permissions import Permission
from app.domain.types import RaceType, StageState, StageType
from app.models import Edition
from app.services.home import find_home_editions

router = APIRouter()


class StageSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    number: int
    date: date
    type: StageType
    distance_km: float
    state: StageState


class EditionSummary(BaseModel):
    id: int
    name: str
    year: int
    type: RaceType
    start_date: date
    end_date: date
    stage_count: int
    # The first stage without an official result.
    next_stage: StageSummary


class Home(BaseModel):
    active: list[EditionSummary]
    upcoming: list[EditionSummary]


@router.get("/home", dependencies=[Depends(require(Permission.SEE_HOME))])
def get_home(session: DatabaseSession) -> Home:
    editions = find_home_editions(session)
    return Home(
        active=[summarise(edition) for edition in editions.active],
        upcoming=[summarise(edition) for edition in editions.upcoming],
    )


def summarise(edition: Edition) -> EditionSummary:
    next_stage = next(stage for stage in edition.stages if stage.state is not StageState.OFFICIAL)
    return EditionSummary(
        id=edition.id,
        name=edition.race.name,
        year=edition.year,
        type=edition.race.type,
        start_date=edition.stages[0].date,
        end_date=edition.stages[-1].date,
        stage_count=len(edition.stages),
        next_stage=StageSummary.model_validate(next_stage),
    )
