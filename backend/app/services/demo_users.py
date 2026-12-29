"""Demo users make the platform easy to try. Sign-in itself knows nothing about them."""

from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Account

# Public on purpose: the sign-in form is filled in with it.
DEMO_PASSWORD = "ride-the-demo"


def list_demo_users(session: Session) -> Sequence[Account]:
    return session.scalars(select(Account).order_by(Account.id)).all()
