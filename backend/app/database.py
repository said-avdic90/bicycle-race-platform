import os

from sqlalchemy import Engine, create_engine

CONNECT_TIMEOUT_SECONDS = 3


def create_database_engine(url: str) -> Engine:
    # A pooled connection dies when the database restarts, so each one is checked before use.
    return create_engine(
        url,
        pool_pre_ping=True,
        connect_args={"connect_timeout": CONNECT_TIMEOUT_SECONDS},
    )


def database_url() -> str:
    return os.environ["DATABASE_URL"]
