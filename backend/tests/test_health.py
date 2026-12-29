from fastapi.testclient import TestClient

from app.main import create_app

# Nothing listens on port 1, so the connection is refused at once.
UNREACHABLE_DATABASE_URL = "postgresql+psycopg://race@127.0.0.1:1/race"


def test_health_reports_unreachable_database() -> None:
    client = TestClient(create_app(UNREACHABLE_DATABASE_URL))

    response = client.get("/api/v1/health")

    assert response.status_code == 503
    assert response.json() == {"detail": "The database is not available. Try again in a moment."}
