from datetime import date
from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import AfterValidator, BaseModel, Field

from app.api.dependencies import (
    CurrentTime,
    DatabaseSession,
    SignedInAccount,
    finish_stages,
    require,
)
from app.api.schemas import EntrySummary, StageSummary, WaypointSummary, summarise_entry
from app.domain.limits import MAX_NAME_LENGTH
from app.domain.permissions import Permission
from app.domain.types import RaceType, StageType, WaypointKind
from app.models import Edition, Stage
from app.services.race_setup import (
    RaceSetup,
    StageSetup,
    WaypointSetup,
    add_stage,
    can_edit,
    change_edition,
    change_stage,
    create_edition,
    find_own_edition,
    find_own_editions,
    publish_edition,
    remove_stage,
)

# The database keeps one decimal, so what is checked must have one too.
Kilometres = Annotated[
    float, Field(allow_inf_nan=False), AfterValidator(lambda kilometres: round(kilometres, 1))
]

router = APIRouter(
    dependencies=[Depends(require(Permission.MANAGE_OWN_RACES)), Depends(finish_stages)]
)


class OwnEdition(BaseModel):
    """A race as its organiser sees it. A draft can still be without stages."""

    id: int
    name: str
    type: RaceType
    # These three are empty until the race has a stage.
    year: int | None
    start_date: date | None
    end_date: date | None
    stage_count: int
    is_published: bool
    # False once the first stage has started.
    can_edit: bool


class OwnStage(StageSummary):
    waypoints: list[WaypointSummary]


class OwnEditionDetails(OwnEdition):
    stages: list[OwnStage]
    start_list: list[EntrySummary]


class CreatedEdition(BaseModel):
    id: int


class RaceForm(BaseModel):
    name: str = Field(max_length=MAX_NAME_LENGTH)
    type: RaceType

    def setup(self) -> RaceSetup:
        return RaceSetup(self.name.strip(), self.type)


class WaypointForm(BaseModel):
    kind: WaypointKind
    # Only for a climb: 1 is the hardest and 3 the easiest.
    category: int | None
    kilometre: Kilometres


class StageForm(BaseModel):
    date: date
    type: StageType
    distance_km: Kilometres
    waypoints: list[WaypointForm]

    def setup(self) -> StageSetup:
        waypoints = [
            WaypointSetup(waypoint.kind, waypoint.category, waypoint.kilometre)
            for waypoint in self.waypoints
        ]
        return StageSetup(self.date, self.type, self.distance_km, waypoints)


@router.get("/me/editions")
def get_own_editions(session: DatabaseSession, account: SignedInAccount) -> list[OwnEdition]:
    return [own_edition(edition) for edition in find_own_editions(session, account.id)]


@router.get("/me/editions/{edition_id}")
def get_own_edition(
    edition_id: int, session: DatabaseSession, account: SignedInAccount
) -> OwnEditionDetails:
    edition = find_own_edition(session, account.id, edition_id)
    return OwnEditionDetails(
        **own_edition(edition).model_dump(),
        stages=[own_stage(stage) for stage in edition.stages],
        start_list=[summarise_entry(entry) for entry in edition.entries],
    )


@router.post("/editions", status_code=HTTPStatus.CREATED)
def post_edition(
    form: RaceForm, session: DatabaseSession, account: SignedInAccount, now: CurrentTime
) -> CreatedEdition:
    edition = create_edition(session, account.id, form.setup(), current_year=now.year)
    return CreatedEdition(id=edition.id)


@router.patch("/editions/{edition_id}", status_code=HTTPStatus.NO_CONTENT)
def patch_edition(
    edition_id: int, form: RaceForm, session: DatabaseSession, account: SignedInAccount
) -> None:
    change_edition(session, account.id, edition_id, form.setup())


@router.post("/editions/{edition_id}/publish", status_code=HTTPStatus.NO_CONTENT)
def post_publish(edition_id: int, session: DatabaseSession, account: SignedInAccount) -> None:
    publish_edition(session, account.id, edition_id)


@router.post("/editions/{edition_id}/stages", status_code=HTTPStatus.NO_CONTENT)
def post_stage(
    edition_id: int, form: StageForm, session: DatabaseSession, account: SignedInAccount
) -> None:
    add_stage(session, account.id, edition_id, form.setup())


@router.patch("/stages/{stage_id}", status_code=HTTPStatus.NO_CONTENT)
def patch_stage(
    stage_id: int, form: StageForm, session: DatabaseSession, account: SignedInAccount
) -> None:
    change_stage(session, account.id, stage_id, form.setup())


@router.delete("/stages/{stage_id}", status_code=HTTPStatus.NO_CONTENT)
def delete_stage(stage_id: int, session: DatabaseSession, account: SignedInAccount) -> None:
    remove_stage(session, account.id, stage_id)


def own_edition(edition: Edition) -> OwnEdition:
    first, last = (edition.stages[0], edition.stages[-1]) if edition.stages else (None, None)
    return OwnEdition(
        id=edition.id,
        name=edition.race.name,
        type=edition.race.type,
        year=edition.year if first else None,
        start_date=first.date if first else None,
        end_date=last.date if last else None,
        stage_count=len(edition.stages),
        is_published=edition.is_published,
        can_edit=can_edit(edition),
    )


def own_stage(stage: Stage) -> OwnStage:
    return OwnStage(
        **StageSummary.model_validate(stage).model_dump(),
        waypoints=[WaypointSummary.model_validate(waypoint) for waypoint in stage.waypoints],
    )
