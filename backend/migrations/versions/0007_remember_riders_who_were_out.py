"""Remember which riders were out of the race before a stage was reopened"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0007"
down_revision: str | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "stage_result",
        sa.Column("was_out", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    # Every new row says it itself.
    op.alter_column("stage_result", "was_out", server_default=None)


def downgrade() -> None:
    op.drop_column("stage_result", "was_out")
