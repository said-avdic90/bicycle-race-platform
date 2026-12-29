"""What routes ask for: a database session, the current time and the signed-in account."""

from collections.abc import Callable, Iterator
from datetime import UTC, datetime
from typing import Annotated

from fastapi import Cookie, Depends, Request
from sqlalchemy.orm import Session

from app.domain.permissions import GUEST, Permission, is_allowed
from app.models import Account
from app.services.errors import NotAllowedError, NotSignedInError
from app.services.sign_in import find_account
from app.services.stage_control import finish_ended_stages

# Cookies on localhost are shared by all ports, so a plain "session" could belong to another app.
SESSION_COOKIE = "bicycle_race_session"


def get_database_session(request: Request) -> Iterator[Session]:
    with Session(request.app.state.engine) as session:
        yield session


def get_current_time() -> datetime:
    return datetime.now(UTC)


DatabaseSession = Annotated[Session, Depends(get_database_session)]
CurrentTime = Annotated[datetime, Depends(get_current_time)]
SessionToken = Annotated[str | None, Cookie(alias=SESSION_COOKIE)]


def get_current_account(
    session: DatabaseSession, now: CurrentTime, token: SessionToken = None
) -> Account | None:
    return find_account(session, token, now) if token else None


def finish_stages(session: DatabaseSession, now: CurrentTime) -> None:
    """Nothing runs in the background, so a request first saves the stages that have ended."""
    finish_ended_stages(session, now)


CurrentAccount = Annotated[Account | None, Depends(get_current_account)]


def get_signed_in_account(account: CurrentAccount) -> Account:
    if account is None:
        raise NotSignedInError
    return account


SignedInAccount = Annotated[Account, Depends(get_signed_in_account)]


def require(permission: Permission) -> Callable[[Account | None], None]:
    """Let a request through only if the role has the permission (ACC-1)."""

    def check(account: CurrentAccount) -> None:
        role = account.role if account else GUEST
        if is_allowed(role, permission):
            return
        raise NotAllowedError if account else NotSignedInError

    return check
