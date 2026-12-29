from datetime import datetime
from typing import Any

from sqlalchemy import CheckConstraint, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.domain.types import LiveEventKind, ResultStatus
from app.models.base import Base, Kilometres, PrimaryKey
from app.models.people import Account


class StageResult(Base):
    __tablename__ = "stage_result"
    __table_args__ = (
        UniqueConstraint("stage_id", "entry_id"),
        # Checked at the end of a transaction, so a correction can swap two riders.
        UniqueConstraint("stage_id", "position", deferrable=True, initially="DEFERRED"),
        CheckConstraint(
            "(status = 'FINISHED') = (position IS NOT NULL)", name="only_finished_has_position"
        ),
        CheckConstraint(
            "(status = 'FINISHED') = (time_seconds IS NOT NULL)", name="only_finished_has_time"
        ),
        CheckConstraint("position >= 1", name="position"),
        CheckConstraint("time_seconds > 0", name="time_seconds"),
    )

    id: Mapped[PrimaryKey]
    stage_id: Mapped[int] = mapped_column(ForeignKey("stage.id"))
    entry_id: Mapped[int] = mapped_column(ForeignKey("entry.id"), index=True)
    status: Mapped[ResultStatus]
    # Whether the rider was out of the race before the stage was reopened. This counts on later
    # stages until the stage is official again (RES-8).
    was_out: Mapped[bool] = mapped_column(default=False)
    position: Mapped[int | None]
    time_seconds: Mapped[int | None]


class WaypointResult(Base):
    __tablename__ = "waypoint_result"
    __table_args__ = (
        UniqueConstraint("waypoint_id", "entry_id"),
        UniqueConstraint("waypoint_id", "position", deferrable=True, initially="DEFERRED"),
        CheckConstraint("position >= 1", name="position"),
    )

    id: Mapped[PrimaryKey]
    waypoint_id: Mapped[int] = mapped_column(ForeignKey("waypoint.id"))
    entry_id: Mapped[int] = mapped_column(ForeignKey("entry.id"))
    position: Mapped[int]


class LiveEvent(Base):
    __tablename__ = "live_event"
    __table_args__ = (CheckConstraint("kilometre >= 0", name="kilometre"),)

    id: Mapped[PrimaryKey]
    stage_id: Mapped[int] = mapped_column(ForeignKey("stage.id"), index=True)
    kind: Mapped[LiveEventKind]
    kilometre: Mapped[Kilometres]
    note: Mapped[str | None]
    # Increases on every change, so that two commissaires cannot overwrite each other.
    version: Mapped[int] = mapped_column(default=1)

    entries: Mapped[list["LiveEventEntry"]] = relationship(
        order_by="LiveEventEntry.entry_id", cascade="all, delete-orphan", passive_deletes=True
    )


class LiveEventEntry(Base):
    """A rider involved in a live event."""

    __tablename__ = "live_event_entry"

    live_event_id: Mapped[int] = mapped_column(
        ForeignKey("live_event.id", ondelete="CASCADE"), primary_key=True
    )
    entry_id: Mapped[int] = mapped_column(ForeignKey("entry.id"), primary_key=True)


class DecisionLog(Base):
    """A commissaire's decision. A database trigger blocks changing or deleting it."""

    __tablename__ = "decision_log"
    __table_args__ = (
        CheckConstraint(
            "waypoint_id IS NULL OR entry_id IS NOT NULL", name="waypoint_correction_has_rider"
        ),
        CheckConstraint("trim(reason) <> ''", name="reason"),
        CheckConstraint(
            "reason IS NOT NULL OR (new_value ->> 'state') IS NOT DISTINCT FROM 'official'",
            name="only_confirmation_without_reason",
        ),
    )

    id: Mapped[PrimaryKey]
    stage_id: Mapped[int] = mapped_column(ForeignKey("stage.id"), index=True)
    # The corrected rider, empty for a confirmation or a reopening. With a waypoint, the
    # correction is about their place at that sprint or climb.
    entry_id: Mapped[int | None] = mapped_column(ForeignKey("entry.id"))
    waypoint_id: Mapped[int | None] = mapped_column(ForeignKey("waypoint.id"))
    commissaire_id: Mapped[int] = mapped_column(ForeignKey("account.id"))
    decided_at: Mapped[datetime]
    old_value: Mapped[dict[str, Any]] = mapped_column(JSONB)
    new_value: Mapped[dict[str, Any]] = mapped_column(JSONB)
    reason: Mapped[str | None]

    commissaire: Mapped[Account] = relationship()
