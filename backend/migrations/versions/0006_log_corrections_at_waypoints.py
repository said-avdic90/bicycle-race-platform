"""Log which rider was corrected at a sprint or climb"""

from collections.abc import Sequence

from alembic import op

revision: str = "0006"
down_revision: str | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.drop_constraint(op.f("ck_decision_log_one_subject"), "decision_log", type_="check")
    op.create_check_constraint(
        op.f("ck_decision_log_waypoint_correction_has_rider"),
        "decision_log",
        "waypoint_id IS NULL OR entry_id IS NOT NULL",
    )


def downgrade() -> None:
    op.drop_constraint(
        op.f("ck_decision_log_waypoint_correction_has_rider"), "decision_log", type_="check"
    )
    op.create_check_constraint(
        op.f("ck_decision_log_one_subject"),
        "decision_log",
        "num_nonnulls(entry_id, waypoint_id) <= 1",
    )
