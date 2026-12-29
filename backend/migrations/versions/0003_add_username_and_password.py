"""Add username and password"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("account", sa.Column("username", sa.String(), nullable=False))
    op.add_column("account", sa.Column("password_hash", sa.String(), nullable=False))
    op.create_unique_constraint(op.f("uq_account_username"), "account", ["username"])


def downgrade() -> None:
    op.drop_column("account", "password_hash")
    op.drop_column("account", "username")
