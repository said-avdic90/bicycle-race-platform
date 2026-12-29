from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.api.dependencies import DatabaseSession, require
from app.api.schemas import EditionSummary, summarise_edition
from app.domain.edition_status import EditionStatus
from app.domain.permissions import Permission
from app.services.editions import find_published_editions

router = APIRouter()


class Home(BaseModel):
    active: list[EditionSummary]
    upcoming: list[EditionSummary]


@router.get("/home", dependencies=[Depends(require(Permission.SEE_HOME))])
def get_home(session: DatabaseSession) -> Home:
    editions = find_published_editions(session)
    return Home(
        active=[summarise_edition(edition) for edition in editions[EditionStatus.ACTIVE]],
        upcoming=[summarise_edition(edition) for edition in editions[EditionStatus.UPCOMING]],
    )
