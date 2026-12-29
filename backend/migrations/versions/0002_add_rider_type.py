"""Add rider type"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("rider", sa.Column("type", sa.String(length=20), nullable=False))
    op.create_check_constraint(
        op.f("ck_rider_ridertype"), "rider", "type IN ('sprinter', 'climber', 'all_rounder')"
    )


def downgrade() -> None:
    op.drop_column("rider", "type")
