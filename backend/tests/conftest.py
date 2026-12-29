import os
from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from factories import FOUR_HOURS, PASSWORD, add_edition, add_entries, add_results, make_account
from fastapi import FastAPI
from fastapi.testclient import TestClient
from live_helpers import RIDERS
from sqlalchemy import URL, Engine, create_engine, make_url, text
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_time, get_database_session
from app.database import create_database_engine
from app.domain.types import Role, StageState
from app.main import create_app
from app.models import Edition, Stage

ALEMBIC_INI = Path(__file__).parents[1] / "alembic.ini"


@pytest.fixture(scope="session")
def test_database_url() -> str:
    url = make_url(os.environ["TEST_DATABASE_URL"])
    recreate_database(url)
    return url.render_as_string(hide_password=False)


@pytest.fixture(scope="session")
def alembic_config(test_database_url: str) -> Config:
    config = Config(ALEMBIC_INI)
    config.set_main_option("sqlalchemy.url", test_database_url)
    return config


@pytest.fixture(scope="session")
def engine(test_database_url: str, alembic_config: Config) -> Iterator[Engine]:
    command.upgrade(alembic_config, "head")
    engine = create_database_engine(test_database_url)
    yield engine
    engine.dispose()


@pytest.fixture
def session(engine: Engine) -> Iterator[Session]:
    # Everything is undone at the end, even what the code commits, so every test starts with
    # empty tables.
    with engine.connect() as connection:
        transaction = connection.begin()
        with Session(connection, join_transaction_mode="create_savepoint") as session:
            yield session
        transaction.rollback()


@pytest.fixture
def app(test_database_url: str, session: Session) -> FastAPI:
    app = create_app(test_database_url)
    app.dependency_overrides[get_database_session] = lambda: session
    return app


@pytest.fixture
def client(app: FastAPI) -> TestClient:
    return TestClient(app)


class CurrentTime:
    """The time the API sees. Tests move it forward instead of waiting."""

    def __init__(self) -> None:
        self.now = datetime(2026, 6, 12, 12, 0, tzinfo=UTC)

    def __call__(self) -> datetime:
        return self.now

    def pass_seconds(self, seconds: float) -> None:
        self.now += timedelta(seconds=seconds)


@pytest.fixture
def time(app: FastAPI) -> CurrentTime:
    time = CurrentTime()
    app.dependency_overrides[get_current_time] = time
    return time


def sign_in(app: FastAPI, session: Session, role: Role, **links: int) -> TestClient:
    """A browser of its own in which a user with this role has signed in."""
    account = make_account(role, **links)
    session.add(account)
    session.flush()
    browser = TestClient(app)
    credentials = {"username": account.username, "password": PASSWORD}
    assert browser.post("/api/v1/session", json=credentials).status_code == 204
    return browser


@pytest.fixture
def fan(app: FastAPI, session: Session) -> TestClient:
    return sign_in(app, session, Role.FAN)


@pytest.fixture
def commissaire(app: FastAPI, session: Session) -> TestClient:
    return sign_in(app, session, Role.COMMISSAIRE)


@pytest.fixture
def organiser(app: FastAPI, session: Session, time: CurrentTime) -> TestClient:
    return sign_in(app, session, Role.ORGANISER)


@pytest.fixture
def other_organiser(app: FastAPI, session: Session) -> TestClient:
    return sign_in(app, session, Role.ORGANISER)


@pytest.fixture
def tour(session: Session) -> Edition:
    """The example from section 6 of the rules, then a stage on which rider C abandons."""
    edition = add_edition(
        session, "Test Tour", [StageState.OFFICIAL, StageState.OFFICIAL, StageState.SCHEDULED]
    )
    add_entries(session, edition, "A", "B", "C")
    add_results(session, edition, 1, ("A", FOUR_HOURS), ("B", FOUR_HOURS), ("C", FOUR_HOURS + 5))
    add_results(session, edition, 2, ("B", FOUR_HOURS), ("A", FOUR_HOURS + 20), dnf="C")
    return edition


@pytest.fixture
def reviewed(session: Session, tour: Edition) -> Stage:
    """Stage 2 of the test tour, waiting for the commissaire."""
    stage = tour.stages[1]
    stage.state = StageState.PROVISIONAL
    session.flush()
    return stage


def recreate_database(url: URL) -> None:
    if not (url.database or "").endswith("_test"):
        raise ValueError("Tests delete their database, so its name must end in _test.")
    server = create_engine(url.set(database="postgres"), isolation_level="AUTOCOMMIT")
    with server.connect() as connection:
        connection.execute(text(f'DROP DATABASE IF EXISTS "{url.database}" WITH (FORCE)'))
        connection.execute(text(f'CREATE DATABASE "{url.database}"'))
    server.dispose()


@pytest.fixture
def stage(session: Session) -> Stage:
    """Stage 2 of a tour with 12 riders. Rider A won stage 1 and leads."""
    edition = add_edition(
        session, "Test Tour", [StageState.OFFICIAL, StageState.SCHEDULED, StageState.SCHEDULED]
    )
    add_entries(session, edition, *RIDERS)
    finishers = [(name, FOUR_HOURS + 10 * index) for index, name in enumerate(RIDERS)]
    add_results(session, edition, 1, *finishers)
    return edition.stages[1]
