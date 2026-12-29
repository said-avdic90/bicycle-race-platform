"""Runs on every start, right after the migrations (DEMO-1)."""

from datetime import UTC, datetime

from sqlalchemy.orm import Session

from app.database import create_database_engine, database_url
from app.seed.demo_data import create_demo_data

if __name__ == "__main__":
    with Session(create_database_engine(database_url())) as session:
        created = create_demo_data(session, today=datetime.now(UTC).date())
    print("Demo data created." if created else "Demo data already exists.")
