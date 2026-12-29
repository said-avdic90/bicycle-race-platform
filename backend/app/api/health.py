from typing import Literal

from fastapi import APIRouter, Request
from pydantic import BaseModel

from app.services.health import check_database

router = APIRouter()


class Health(BaseModel):
    status: Literal["ok"]


@router.get("/health")
def get_health(request: Request) -> Health:
    check_database(request.app.state.engine)
    return Health(status="ok")
