from datetime import datetime
from enum import StrEnum
from typing import Annotated

from sqlalchemy import DateTime, Enum, MetaData, Numeric
from sqlalchemy.orm import DeclarativeBase, mapped_column

ENUM_LENGTH = 20

# Kilometres have one decimal, for example 98.4.
Kilometres = Annotated[float, mapped_column(Numeric(5, 1, asdecimal=False))]
PrimaryKey = Annotated[int, mapped_column(primary_key=True)]


class Base(DeclarativeBase):
    # Fixed names let a migration change a constraint later, and tests check which one failed.
    metadata = MetaData(
        naming_convention={
            "pk": "pk_%(table_name)s",
            "fk": "fk_%(table_name)s_%(column_0_name)s",
            "uq": "uq_%(table_name)s_%(column_0_N_name)s",
            "ck": "ck_%(table_name)s_%(constraint_name)s",
            "ix": "ix_%(table_name)s_%(column_0_N_name)s",
        }
    )
    type_annotation_map = {
        datetime: DateTime(timezone=True),
        # Text with a check instead of a PostgreSQL enum, which is hard to change in a migration.
        StrEnum: Enum(
            StrEnum,
            native_enum=False,
            create_constraint=True,
            length=ENUM_LENGTH,
            values_callable=lambda members: [member.value for member in members],
        ),
    }
