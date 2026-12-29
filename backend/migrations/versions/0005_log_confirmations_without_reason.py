"""Log confirmations, which need no reason"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.alter_column("decision_log", "reason", existing_type=sa.String(), nullable=True)
    op.create_check_constraint(
        op.f("ck_decision_log_only_confirmation_without_reason"),
        "decision_log",
        "reason IS NOT NULL OR (new_value ->> 'state') IS NOT DISTINCT FROM 'official'",
    )


def downgrade() -> None:
    op.drop_constraint(
        op.f("ck_decision_log_only_confirmation_without_reason"), "decision_log", type_="check"
    )
    op.alter_column("decision_log", "reason", existing_type=sa.String(), nullable=False)
