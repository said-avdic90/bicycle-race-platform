from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, inspect

from app.models import Base


def test_migrations_create_exactly_the_tables_of_the_models(
    engine: Engine, alembic_config: Config
) -> None:
    command.check(alembic_config)

    tables = set(inspect(engine).get_table_names())
    assert tables == set(Base.metadata.tables) | {"alembic_version"}


def test_migrations_can_be_undone_and_repeated(engine: Engine, alembic_config: Config) -> None:
    command.downgrade(alembic_config, "base")
    assert inspect(engine).get_table_names() == ["alembic_version"]

    command.upgrade(alembic_config, "head")
    assert "stage_result" in inspect(engine).get_table_names()
