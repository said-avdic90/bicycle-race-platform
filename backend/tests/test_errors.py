"""Requests that the database refuses must end with a clear answer, not with a crash."""

from fastapi.testclient import TestClient
from setup_helpers import race_form

NUL = "\0"


def test_text_that_cannot_be_saved_is_refused(client: TestClient, organiser: TestClient) -> None:
    credentials = {"username": f"fan{NUL}", "password": "secret"}
    assert client.post("/api/v1/session", json=credentials).status_code == 422

    answer = organiser.post("/api/v1/editions", json=race_form(f"New{NUL}Tour"))

    assert answer.status_code == 422
    assert "cannot be saved" in answer.json()["detail"]
