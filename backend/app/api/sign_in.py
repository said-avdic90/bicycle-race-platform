from http import HTTPStatus

from fastapi import APIRouter, Request, Response
from pydantic import BaseModel, ConfigDict

from app.api.dependencies import (
    SESSION_COOKIE,
    CurrentAccount,
    CurrentTime,
    DatabaseSession,
    SessionToken,
)
from app.domain.types import Role
from app.services import sign_in

router = APIRouter()


class AccountInfo(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    role: Role


class SessionInfo(BaseModel):
    # Empty for a guest.
    account: AccountInfo | None


class SignInRequest(BaseModel):
    username: str
    password: str


@router.get("/session")
def get_session(account: CurrentAccount) -> SessionInfo:
    return SessionInfo(account=AccountInfo.model_validate(account) if account else None)


@router.post("/session", status_code=HTTPStatus.NO_CONTENT)
def post_session(
    body: SignInRequest,
    request: Request,
    response: Response,
    session: DatabaseSession,
    now: CurrentTime,
    old_token: SessionToken = None,
) -> None:
    token = sign_in.sign_in(session, body.username, body.password, now, old_token)
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=int(sign_in.SESSION_LIFETIME.total_seconds()),
        httponly=True,
        samesite="strict",
        # A demo on localhost has no HTTPS, and browsers would drop a secure cookie there.
        secure=request.url.scheme == "https",
    )


@router.delete("/session", status_code=HTTPStatus.NO_CONTENT)
def delete_session(
    response: Response, session: DatabaseSession, token: SessionToken = None
) -> None:
    if token:
        sign_in.sign_out(session, token)
    response.delete_cookie(SESSION_COOKIE)
