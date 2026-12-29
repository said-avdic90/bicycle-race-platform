from datetime import date, datetime

from sqlalchemy import CheckConstraint, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.domain.types import ClockSpeed, RaceType, StageState, StageType, WaypointKind
from app.models.base import Base, Kilometres, PrimaryKey
from app.models.people import Rider, Team
from app.models.results import LiveEvent, StageResult, WaypointResult

ALLOWED_SPEEDS = ", ".join(str(speed.value) for speed in ClockSpeed)


class Race(Base):
    __tablename__ = "race"

    id: Mapped[PrimaryKey]
    name: Mapped[str]
    type: Mapped[RaceType]


class Edition(Base):
    __tablename__ = "edition"
    __table_args__ = (UniqueConstraint("race_id", "year"),)

    id: Mapped[PrimaryKey]
    race_id: Mapped[int] = mapped_column(ForeignKey("race.id"))
    year: Mapped[int]
    organiser_id: Mapped[int] = mapped_column(ForeignKey("account.id"))
    is_published: Mapped[bool] = mapped_column(default=False)

    race: Mapped[Race] = relationship()
    stages: Mapped[list["Stage"]] = relationship(order_by="Stage.number", back_populates="edition")
    entries: Mapped[list["Entry"]] = relationship(order_by="Entry.bib_number", viewonly=True)


class Stage(Base):
    __tablename__ = "stage"
    __table_args__ = (
        # Checked at the end of a transaction, so stages can be renumbered.
        UniqueConstraint("edition_id", "number", deferrable=True, initially="DEFERRED"),
        CheckConstraint("number >= 1", name="number"),
        CheckConstraint("distance_km > 0", name="distance_km"),
        CheckConstraint("clock_elapsed_seconds >= 0", name="clock_elapsed_seconds"),
        CheckConstraint(f"clock_speed IN ({ALLOWED_SPEEDS})", name="clock_speed"),
    )

    id: Mapped[PrimaryKey]
    edition_id: Mapped[int] = mapped_column(ForeignKey("edition.id"))
    number: Mapped[int]
    date: Mapped[date]
    type: Mapped[StageType]
    distance_km: Mapped[Kilometres]
    state: Mapped[StageState] = mapped_column(default=StageState.SCHEDULED)
    version: Mapped[int] = mapped_column()

    # Race time collected up to the last pause or speed change. While the clock runs,
    # the time since clock_started_at, multiplied by the speed, is added to it.
    clock_elapsed_seconds: Mapped[int] = mapped_column(default=0)
    clock_started_at: Mapped[datetime | None]
    clock_speed: Mapped[int] = mapped_column(default=ClockSpeed.X1.value)

    edition: Mapped[Edition] = relationship(back_populates="stages")
    waypoints: Mapped[list["Waypoint"]] = relationship(
        order_by="Waypoint.kilometre", cascade="all, delete-orphan", passive_deletes=True
    )
    results: Mapped[list[StageResult]] = relationship(
        order_by=(StageResult.position, StageResult.status, StageResult.entry_id), viewonly=True
    )
    # The latest first.
    events: Mapped[list[LiveEvent]] = relationship(
        order_by=(LiveEvent.kilometre.desc(), LiveEvent.id.desc()), viewonly=True
    )

    # SQLAlchemy increases the version on every change and rejects one based on an old version.
    __mapper_args__ = {"version_id_col": version}


class Waypoint(Base):
    __tablename__ = "waypoint"
    __table_args__ = (
        CheckConstraint(
            "(kind = 'climb') = (category IS NOT NULL)", name="only_climb_has_category"
        ),
        CheckConstraint("category BETWEEN 1 AND 3", name="category"),
        CheckConstraint("kilometre > 0", name="kilometre"),
    )

    id: Mapped[PrimaryKey]
    stage_id: Mapped[int] = mapped_column(ForeignKey("stage.id", ondelete="CASCADE"), index=True)
    kind: Mapped[WaypointKind]
    category: Mapped[int | None]
    kilometre: Mapped[Kilometres]

    results: Mapped[list[WaypointResult]] = relationship(
        order_by=WaypointResult.position, viewonly=True
    )


class Entry(Base):
    __tablename__ = "entry"
    __table_args__ = (
        UniqueConstraint("edition_id", "rider_id"),
        UniqueConstraint("edition_id", "bib_number"),
        CheckConstraint("bib_number >= 1", name="bib_number"),
    )

    id: Mapped[PrimaryKey]
    edition_id: Mapped[int] = mapped_column(ForeignKey("edition.id"))
    rider_id: Mapped[int] = mapped_column(ForeignKey("rider.id"), index=True)
    # The team at the time of the race. A later transfer changes only rider.current_team_id.
    team_id: Mapped[int] = mapped_column(ForeignKey("team.id"))
    bib_number: Mapped[int]

    rider: Mapped[Rider] = relationship()
    team: Mapped[Team] = relationship()
