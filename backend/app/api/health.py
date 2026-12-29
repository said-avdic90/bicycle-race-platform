from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel

from app.api.dependencies import DatabaseSession
from app.services.health import check_database

router = APIRouter()


class Health(BaseModel):
    status: Literal["ok"]


@router.get("/health")
def get_health(session: DatabaseSession) -> Health:
    check_database(session)
    return Health(status="ok")
