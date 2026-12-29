"""Add a version to live events"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # The default is only for the events that exist already.
    op.add_column(
        "live_event", sa.Column("version", sa.Integer(), nullable=False, server_default="1")
    )
    op.alter_column("live_event", "version", server_default=None)


def downgrade() -> None:
    op.drop_column("live_event", "version")
