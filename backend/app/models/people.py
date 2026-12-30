from datetime import date, datetime

from sqlalchemy import CheckConstraint, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.domain.types import RiderType, Role
from app.models.base import Base, PrimaryKey


class Country(Base):
    """The rows come from a migration, because each needs a picture in the frontend."""

    __tablename__ = "country"

    # From ISO 3166, for example BE.
    code: Mapped[str] = mapped_column(String(2), primary_key=True)
    name: Mapped[str] = mapped_column(unique=True)
    # The address of the picture, for example /flags/be.svg.
    flag: Mapped[str]


class Team(Base):
    __tablename__ = "team"

    id: Mapped[PrimaryKey]
    name: Mapped[str]
    country_code: Mapped[str] = mapped_column(ForeignKey("country.code"))

    country: Mapped[Country] = relationship()


class Rider(Base):
    __tablename__ = "rider"

    id: Mapped[PrimaryKey]
    name: Mapped[str]
    birth_date: Mapped[date]
    type: Mapped[RiderType]
    current_team_id: Mapped[int | None] = mapped_column(ForeignKey("team.id"), index=True)
    country_code: Mapped[str] = mapped_column(ForeignKey("country.code"))

    country: Mapped[Country] = relationship()


class Account(Base):
    __tablename__ = "account"
    __table_args__ = (
        CheckConstraint("(role = 'rider') = (rider_id IS NOT NULL)", name="rider_link"),
        CheckConstraint("(role = 'team_staff') = (team_id IS NOT NULL)", name="team_link"),
    )

    id: Mapped[PrimaryKey]
    name: Mapped[str]
    username: Mapped[str] = mapped_column(unique=True)
    password_hash: Mapped[str]
    role: Mapped[Role]
    rider_id: Mapped[int | None] = mapped_column(ForeignKey("rider.id"))
    team_id: Mapped[int | None] = mapped_column(ForeignKey("team.id"))


class AccountSession(Base):
    __tablename__ = "session"

    # Only a hash is stored, so a copy of the database cannot be used to sign in.
    token_hash: Mapped[str] = mapped_column(primary_key=True)
    account_id: Mapped[int] = mapped_column(ForeignKey("account.id"))
    expires_at: Mapped[datetime]


class Favourite(Base):
    __tablename__ = "favourite"
    __table_args__ = (
        CheckConstraint("num_nonnulls(rider_id, team_id, race_id) = 1", name="one_target"),
        UniqueConstraint(
            "account_id",
            "rider_id",
            "team_id",
            "race_id",
            postgresql_nulls_not_distinct=True,
        ),
    )

    id: Mapped[PrimaryKey]
    account_id: Mapped[int] = mapped_column(ForeignKey("account.id"))
    rider_id: Mapped[int | None] = mapped_column(ForeignKey("rider.id"))
    team_id: Mapped[int | None] = mapped_column(ForeignKey("team.id"))
    race_id: Mapped[int | None] = mapped_column(ForeignKey("race.id"))
