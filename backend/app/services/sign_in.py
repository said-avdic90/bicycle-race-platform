from datetime import datetime, timedelta
from hashlib import sha256
from secrets import token_urlsafe

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models import Account, AccountSession
from app.services.errors import WrongCredentialsError
from app.services.passwords import verify_password

SESSION_LIFETIME = timedelta(days=7)


def sign_in(
    session: Session, username: str, password: str, now: datetime, old_token: str | None
) -> str:
    """Replace the old session with a new one and return its token."""
    account = session.scalar(select(Account).where(Account.username == username))
    if account is None or not verify_password(password, account.password_hash):
        raise WrongCredentialsError

    if old_token:
        delete_session(session, old_token)
    session.execute(delete(AccountSession).where(AccountSession.expires_at <= now))
    token = token_urlsafe()
    session.add(
        AccountSession(
            token_hash=hash_token(token),
            account_id=account.id,
            expires_at=now + SESSION_LIFETIME,
        )
    )
    session.commit()
    return token


def sign_out(session: Session, token: str) -> None:
    delete_session(session, token)
    session.commit()


def delete_session(session: Session, token: str) -> None:
    session.execute(delete(AccountSession).where(AccountSession.token_hash == hash_token(token)))


def find_account(session: Session, token: str, now: datetime) -> Account | None:
    return session.scalar(
        select(Account)
        .join(AccountSession, AccountSession.account_id == Account.id)
        .where(AccountSession.token_hash == hash_token(token), AccountSession.expires_at > now)
    )


def hash_token(token: str) -> str:
    """Only the browser keeps the token. The database gets its hash."""
    return sha256(token.encode()).hexdigest()
