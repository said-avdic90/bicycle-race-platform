from fastapi import APIRouter
from pydantic import BaseModel

from app.api.dependencies import DatabaseSession
from app.domain.types import Role
from app.services.demo_users import DEMO_PASSWORD, list_demo_users

router = APIRouter()


class DemoUser(BaseModel):
    name: str
    role: Role
    username: str
    password: str


@router.get("/demo-users")
def get_demo_users(session: DatabaseSession) -> list[DemoUser]:
    return [
        DemoUser(
            name=account.name, role=account.role, username=account.username, password=DEMO_PASSWORD
        )
        for account in list_demo_users(session)
    ]
