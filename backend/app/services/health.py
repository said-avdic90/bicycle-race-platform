from sqlalchemy import Engine, text
from sqlalchemy.exc import OperationalError

from app.services.errors import DatabaseUnavailableError


def check_database(engine: Engine) -> None:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except OperationalError as error:
        raise DatabaseUnavailableError from error
