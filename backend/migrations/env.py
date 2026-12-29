from alembic import context
from sqlalchemy import create_engine

from app.database import database_url
from app.models import Base


def run_migrations() -> None:
    # Tests pass the address of their own database.
    url = context.config.get_main_option("sqlalchemy.url") or database_url()
    with create_engine(url).connect() as connection:
        context.configure(connection=connection, target_metadata=Base.metadata)
        with context.begin_transaction():
            context.run_migrations()


run_migrations()
