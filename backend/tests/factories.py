from itertools import count

from app.domain.types import Role
from app.models import Account
from app.services.passwords import hash_password

PASSWORD = "a-test-password"
# Hashing is slow on purpose, so all test accounts share one hash.
PASSWORD_HASH = hash_password(PASSWORD)
numbers = count(1)


def make_account(
    role: Role, name: str = "Test Account", rider_id: int | None = None, team_id: int | None = None
) -> Account:
    return Account(
        name=name,
        role=role,
        username=f"user-{next(numbers)}",
        password_hash=PASSWORD_HASH,
        rider_id=rider_id,
        team_id=team_id,
    )
