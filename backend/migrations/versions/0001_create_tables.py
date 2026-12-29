"""Create tables"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "race",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column(
            "type",
            sa.Enum(
                "multi_stage",
                "one_day",
                name="racetype",
                native_enum=False,
                create_constraint=True,
                length=20,
            ),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_race")),
    )
    op.create_table(
        "team",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_team")),
    )
    op.create_table(
        "rider",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column("birth_date", sa.Date(), nullable=False),
        sa.Column("current_team_id", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(
            ["current_team_id"], ["team.id"], name=op.f("fk_rider_current_team_id")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_rider")),
    )
    op.create_index(op.f("ix_rider_current_team_id"), "rider", ["current_team_id"], unique=False)
    op.create_table(
        "account",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(), nullable=False),
        sa.Column(
            "role",
            sa.Enum(
                "fan",
                "rider",
                "team_staff",
                "media",
                "organiser",
                "commissaire",
                name="role",
                native_enum=False,
                create_constraint=True,
                length=20,
            ),
            nullable=False,
        ),
        sa.Column("rider_id", sa.Integer(), nullable=True),
        sa.Column("team_id", sa.Integer(), nullable=True),
        sa.CheckConstraint(
            "(role = 'rider') = (rider_id IS NOT NULL)", name=op.f("ck_account_rider_link")
        ),
        sa.CheckConstraint(
            "(role = 'team_staff') = (team_id IS NOT NULL)", name=op.f("ck_account_team_link")
        ),
        sa.ForeignKeyConstraint(["rider_id"], ["rider.id"], name=op.f("fk_account_rider_id")),
        sa.ForeignKeyConstraint(["team_id"], ["team.id"], name=op.f("fk_account_team_id")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_account")),
    )
    op.create_table(
        "edition",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("race_id", sa.Integer(), nullable=False),
        sa.Column("year", sa.Integer(), nullable=False),
        sa.Column("organiser_id", sa.Integer(), nullable=False),
        sa.Column("is_published", sa.Boolean(), nullable=False),
        sa.ForeignKeyConstraint(
            ["organiser_id"], ["account.id"], name=op.f("fk_edition_organiser_id")
        ),
        sa.ForeignKeyConstraint(["race_id"], ["race.id"], name=op.f("fk_edition_race_id")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_edition")),
        sa.UniqueConstraint("race_id", "year", name=op.f("uq_edition_race_id_year")),
    )
    op.create_table(
        "favourite",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("account_id", sa.Integer(), nullable=False),
        sa.Column("rider_id", sa.Integer(), nullable=True),
        sa.Column("team_id", sa.Integer(), nullable=True),
        sa.Column("race_id", sa.Integer(), nullable=True),
        sa.CheckConstraint(
            "num_nonnulls(rider_id, team_id, race_id) = 1", name=op.f("ck_favourite_one_target")
        ),
        sa.ForeignKeyConstraint(
            ["account_id"], ["account.id"], name=op.f("fk_favourite_account_id")
        ),
        sa.ForeignKeyConstraint(["race_id"], ["race.id"], name=op.f("fk_favourite_race_id")),
        sa.ForeignKeyConstraint(["rider_id"], ["rider.id"], name=op.f("fk_favourite_rider_id")),
        sa.ForeignKeyConstraint(["team_id"], ["team.id"], name=op.f("fk_favourite_team_id")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_favourite")),
        sa.UniqueConstraint(
            "account_id",
            "rider_id",
            "team_id",
            "race_id",
            name=op.f("uq_favourite_account_id_rider_id_team_id_race_id"),
            postgresql_nulls_not_distinct=True,
        ),
    )
    op.create_table(
        "session",
        sa.Column("token_hash", sa.String(), nullable=False),
        sa.Column("account_id", sa.Integer(), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["account_id"], ["account.id"], name=op.f("fk_session_account_id")),
        sa.PrimaryKeyConstraint("token_hash", name=op.f("pk_session")),
    )
    op.create_table(
        "entry",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("edition_id", sa.Integer(), nullable=False),
        sa.Column("rider_id", sa.Integer(), nullable=False),
        sa.Column("team_id", sa.Integer(), nullable=False),
        sa.Column("bib_number", sa.Integer(), nullable=False),
        sa.CheckConstraint("bib_number >= 1", name=op.f("ck_entry_bib_number")),
        sa.ForeignKeyConstraint(["edition_id"], ["edition.id"], name=op.f("fk_entry_edition_id")),
        sa.ForeignKeyConstraint(["rider_id"], ["rider.id"], name=op.f("fk_entry_rider_id")),
        sa.ForeignKeyConstraint(["team_id"], ["team.id"], name=op.f("fk_entry_team_id")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_entry")),
        sa.UniqueConstraint(
            "edition_id", "bib_number", name=op.f("uq_entry_edition_id_bib_number")
        ),
        sa.UniqueConstraint("edition_id", "rider_id", name=op.f("uq_entry_edition_id_rider_id")),
    )
    op.create_index(op.f("ix_entry_rider_id"), "entry", ["rider_id"], unique=False)
    op.create_table(
        "stage",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("edition_id", sa.Integer(), nullable=False),
        sa.Column("number", sa.Integer(), nullable=False),
        sa.Column("date", sa.Date(), nullable=False),
        sa.Column(
            "type",
            sa.Enum(
                "flat",
                "hilly",
                "mountain",
                name="stagetype",
                native_enum=False,
                create_constraint=True,
                length=20,
            ),
            nullable=False,
        ),
        sa.Column("distance_km", sa.Numeric(precision=5, scale=1, asdecimal=False), nullable=False),
        sa.Column(
            "state",
            sa.Enum(
                "scheduled",
                "live",
                "provisional",
                "official",
                name="stagestate",
                native_enum=False,
                create_constraint=True,
                length=20,
            ),
            nullable=False,
        ),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("clock_elapsed_seconds", sa.Integer(), nullable=False),
        sa.Column("clock_started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("clock_speed", sa.Integer(), nullable=False),
        sa.CheckConstraint(
            "clock_elapsed_seconds >= 0", name=op.f("ck_stage_clock_elapsed_seconds")
        ),
        sa.CheckConstraint("clock_speed IN (1, 10, 30, 60)", name=op.f("ck_stage_clock_speed")),
        sa.CheckConstraint("distance_km > 0", name=op.f("ck_stage_distance_km")),
        sa.CheckConstraint("number >= 1", name=op.f("ck_stage_number")),
        sa.ForeignKeyConstraint(["edition_id"], ["edition.id"], name=op.f("fk_stage_edition_id")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_stage")),
        sa.UniqueConstraint(
            "edition_id",
            "number",
            deferrable=True,
            initially="DEFERRED",
            name=op.f("uq_stage_edition_id_number"),
        ),
    )
    op.create_table(
        "live_event",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("stage_id", sa.Integer(), nullable=False),
        sa.Column(
            "kind",
            sa.Enum(
                "attack",
                "crash",
                "abandon",
                "note",
                name="liveeventkind",
                native_enum=False,
                create_constraint=True,
                length=20,
            ),
            nullable=False,
        ),
        sa.Column("kilometre", sa.Numeric(precision=5, scale=1, asdecimal=False), nullable=False),
        sa.Column("note", sa.String(), nullable=True),
        sa.CheckConstraint("kilometre >= 0", name=op.f("ck_live_event_kilometre")),
        sa.ForeignKeyConstraint(["stage_id"], ["stage.id"], name=op.f("fk_live_event_stage_id")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_live_event")),
    )
    op.create_index(op.f("ix_live_event_stage_id"), "live_event", ["stage_id"], unique=False)
    op.create_table(
        "stage_result",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("stage_id", sa.Integer(), nullable=False),
        sa.Column("entry_id", sa.Integer(), nullable=False),
        sa.Column(
            "status",
            sa.Enum(
                "FINISHED",
                "DNS",
                "DNF",
                "OTL",
                "DSQ",
                name="resultstatus",
                native_enum=False,
                create_constraint=True,
                length=20,
            ),
            nullable=False,
        ),
        sa.Column("position", sa.Integer(), nullable=True),
        sa.Column("time_seconds", sa.Integer(), nullable=True),
        sa.CheckConstraint(
            "(status = 'FINISHED') = (position IS NOT NULL)",
            name=op.f("ck_stage_result_only_finished_has_position"),
        ),
        sa.CheckConstraint(
            "(status = 'FINISHED') = (time_seconds IS NOT NULL)",
            name=op.f("ck_stage_result_only_finished_has_time"),
        ),
        sa.CheckConstraint("position >= 1", name=op.f("ck_stage_result_position")),
        sa.CheckConstraint("time_seconds > 0", name=op.f("ck_stage_result_time_seconds")),
        sa.ForeignKeyConstraint(["entry_id"], ["entry.id"], name=op.f("fk_stage_result_entry_id")),
        sa.ForeignKeyConstraint(["stage_id"], ["stage.id"], name=op.f("fk_stage_result_stage_id")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_stage_result")),
        sa.UniqueConstraint("stage_id", "entry_id", name=op.f("uq_stage_result_stage_id_entry_id")),
        sa.UniqueConstraint(
            "stage_id",
            "position",
            deferrable=True,
            initially="DEFERRED",
            name=op.f("uq_stage_result_stage_id_position"),
        ),
    )
    op.create_index(op.f("ix_stage_result_entry_id"), "stage_result", ["entry_id"], unique=False)
    op.create_table(
        "waypoint",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("stage_id", sa.Integer(), nullable=False),
        sa.Column(
            "kind",
            sa.Enum(
                "sprint",
                "climb",
                name="waypointkind",
                native_enum=False,
                create_constraint=True,
                length=20,
            ),
            nullable=False,
        ),
        sa.Column("category", sa.Integer(), nullable=True),
        sa.Column("kilometre", sa.Numeric(precision=5, scale=1, asdecimal=False), nullable=False),
        sa.CheckConstraint(
            "(kind = 'climb') = (category IS NOT NULL)",
            name=op.f("ck_waypoint_only_climb_has_category"),
        ),
        sa.CheckConstraint("category BETWEEN 1 AND 3", name=op.f("ck_waypoint_category")),
        sa.CheckConstraint("kilometre > 0", name=op.f("ck_waypoint_kilometre")),
        sa.ForeignKeyConstraint(
            ["stage_id"], ["stage.id"], name=op.f("fk_waypoint_stage_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_waypoint")),
    )
    op.create_index(op.f("ix_waypoint_stage_id"), "waypoint", ["stage_id"], unique=False)
    op.create_table(
        "decision_log",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("stage_id", sa.Integer(), nullable=False),
        sa.Column("entry_id", sa.Integer(), nullable=True),
        sa.Column("waypoint_id", sa.Integer(), nullable=True),
        sa.Column("commissaire_id", sa.Integer(), nullable=False),
        sa.Column("decided_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("old_value", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("new_value", postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column("reason", sa.String(), nullable=False),
        sa.CheckConstraint("trim(reason) <> ''", name=op.f("ck_decision_log_reason")),
        sa.CheckConstraint(
            "num_nonnulls(entry_id, waypoint_id) <= 1", name=op.f("ck_decision_log_one_subject")
        ),
        sa.ForeignKeyConstraint(
            ["commissaire_id"], ["account.id"], name=op.f("fk_decision_log_commissaire_id")
        ),
        sa.ForeignKeyConstraint(["entry_id"], ["entry.id"], name=op.f("fk_decision_log_entry_id")),
        sa.ForeignKeyConstraint(["stage_id"], ["stage.id"], name=op.f("fk_decision_log_stage_id")),
        sa.ForeignKeyConstraint(
            ["waypoint_id"], ["waypoint.id"], name=op.f("fk_decision_log_waypoint_id")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_decision_log")),
    )
    op.create_index(op.f("ix_decision_log_stage_id"), "decision_log", ["stage_id"], unique=False)
    op.create_table(
        "live_event_entry",
        sa.Column("live_event_id", sa.Integer(), nullable=False),
        sa.Column("entry_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["entry_id"], ["entry.id"], name=op.f("fk_live_event_entry_entry_id")
        ),
        sa.ForeignKeyConstraint(
            ["live_event_id"],
            ["live_event.id"],
            name=op.f("fk_live_event_entry_live_event_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("live_event_id", "entry_id", name=op.f("pk_live_event_entry")),
    )
    op.create_table(
        "waypoint_result",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("waypoint_id", sa.Integer(), nullable=False),
        sa.Column("entry_id", sa.Integer(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.CheckConstraint("position >= 1", name=op.f("ck_waypoint_result_position")),
        sa.ForeignKeyConstraint(
            ["entry_id"], ["entry.id"], name=op.f("fk_waypoint_result_entry_id")
        ),
        sa.ForeignKeyConstraint(
            ["waypoint_id"], ["waypoint.id"], name=op.f("fk_waypoint_result_waypoint_id")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_waypoint_result")),
        sa.UniqueConstraint(
            "waypoint_id", "entry_id", name=op.f("uq_waypoint_result_waypoint_id_entry_id")
        ),
        sa.UniqueConstraint(
            "waypoint_id",
            "position",
            deferrable=True,
            initially="DEFERRED",
            name=op.f("uq_waypoint_result_waypoint_id_position"),
        ),
    )

    # COR-5: entries in the decision log can only be added. The database makes sure of it,
    # so no mistake in the code can rewrite a decision.
    op.execute(
        """
        CREATE FUNCTION reject_decision_log_change() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN
          RAISE EXCEPTION 'Entries in the decision log cannot be changed or deleted';
        END
        $$
        """
    )
    op.execute(
        """
        CREATE TRIGGER decision_log_only_adds BEFORE UPDATE OR DELETE ON decision_log
        FOR EACH ROW EXECUTE FUNCTION reject_decision_log_change()
        """
    )


def downgrade() -> None:
    op.drop_table("waypoint_result")
    op.drop_table("live_event_entry")
    op.drop_index(op.f("ix_decision_log_stage_id"), table_name="decision_log")
    op.drop_table("decision_log")
    op.drop_index(op.f("ix_waypoint_stage_id"), table_name="waypoint")
    op.drop_table("waypoint")
    op.drop_index(op.f("ix_stage_result_entry_id"), table_name="stage_result")
    op.drop_table("stage_result")
    op.drop_index(op.f("ix_live_event_stage_id"), table_name="live_event")
    op.drop_table("live_event")
    op.drop_table("stage")
    op.drop_index(op.f("ix_entry_rider_id"), table_name="entry")
    op.drop_table("entry")
    op.drop_table("session")
    op.drop_table("favourite")
    op.drop_table("edition")
    op.drop_table("account")
    op.drop_index(op.f("ix_rider_current_team_id"), table_name="rider")
    op.drop_table("rider")
    op.drop_table("team")
    op.drop_table("race")
    op.execute("DROP FUNCTION reject_decision_log_change()")
