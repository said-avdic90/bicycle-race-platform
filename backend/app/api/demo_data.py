from http import HTTPStatus

from fastapi import APIRouter, Depends

from app.api.dependencies import CurrentTime, DatabaseSession, require
from app.domain.permissions import Permission
from app.seed.demo_data import reset_demo_data

router = APIRouter(dependencies=[Depends(require(Permission.RESET_DEMO_DATA))])


@router.post("/demo-data/reset", status_code=HTTPStatus.NO_CONTENT)
def post_reset(session: DatabaseSession, now: CurrentTime) -> None:
    reset_demo_data(session, now.date())
