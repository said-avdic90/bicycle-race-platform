from alembic import command
from alembic.config import Config
from sqlalchemy import Engine, inspect, text

from app.models import Base
from app.seed.people import TEAMS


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


def test_DEMO_7_older_database_gets_the_same_countries_as_a_new_one(
    engine: Engine, alembic_config: Config
) -> None:
    riders = {rider.name: rider.country for team in TEAMS for rider in team.riders}
    command.downgrade(alembic_config, "0007")
    with engine.begin() as connection:
        connection.execute(
            text("INSERT INTO team (name) VALUES (:name)"), [{"name": team.name} for team in TEAMS]
        )
        connection.execute(
            text(
                "INSERT INTO rider (name, birth_date, type) VALUES (:name, '2000-01-01', 'climber')"
            ),
            [{"name": name} for name in riders],
        )

    try:
        command.upgrade(alembic_config, "head")
        with engine.connect() as connection:
            saved_teams = connection.execute(text("SELECT name, country_code FROM team")).all()
            saved_riders = connection.execute(text("SELECT name, country_code FROM rider")).all()
    finally:
        with engine.begin() as connection:
            connection.execute(text("DELETE FROM rider"))
            connection.execute(text("DELETE FROM team"))

    assert dict(saved_teams) == {team.name: team.country for team in TEAMS}
    assert dict(saved_riders) == riders
