"""What the tests of race setup and start lists have in common."""

from typing import Any

from fastapi.testclient import TestClient
from httpx2 import Response

from app.models import Edition


def race_form(name: str = "New Tour", type_: str = "multi_stage") -> dict[str, Any]:
    return {"name": name, "type": type_}


def stage_form(day: str = "2026-07-01", **changes: object) -> dict[str, Any]:
    return {"date": day, "type": "flat", "distance_km": 150, "waypoints": [], **changes}


def create_race(browser: TestClient, type_: str = "multi_stage") -> int:
    answer = browser.post("/api/v1/editions", json=race_form(type_=type_))
    assert answer.status_code == 201
    return answer.json()["id"]


def add_stage(browser: TestClient, edition_id: int, day: str, **changes: object) -> Response:
    return browser.post(f"/api/v1/editions/{edition_id}/stages", json=stage_form(day, **changes))


def create_tour(browser: TestClient, *days: str) -> int:
    edition_id = create_race(browser)
    for day in days:
        assert add_stage(browser, edition_id, day).status_code == 204
    return edition_id


def publish(browser: TestClient, edition_id: int) -> int:
    return browser.post(f"/api/v1/editions/{edition_id}/publish").status_code


def add_entries(browser: TestClient, edition_id: int, **who: int) -> int:
    """Add a team_id or a rider_id."""
    return browser.post(f"/api/v1/editions/{edition_id}/entries", json=who).status_code


def own_race(browser: TestClient, edition_id: int) -> dict[str, Any]:
    return browser.get(f"/api/v1/me/editions/{edition_id}").json()


def every_change(browser: TestClient, edition: Edition) -> set[int]:
    """The status codes of all requests that change a race."""
    stage, entry = edition.stages[0], edition.entries[0]
    answers = [
        browser.patch(f"/api/v1/editions/{edition.id}", json=race_form()),
        browser.post(f"/api/v1/editions/{edition.id}/publish"),
        browser.post(f"/api/v1/editions/{edition.id}/stages", json=stage_form()),
        browser.patch(f"/api/v1/stages/{stage.id}", json=stage_form()),
        browser.delete(f"/api/v1/stages/{stage.id}"),
        browser.post(f"/api/v1/editions/{edition.id}/entries", json={"team_id": entry.team_id}),
        browser.post(f"/api/v1/editions/{edition.id}/entries", json={"rider_id": entry.rider_id}),
        browser.delete(f"/api/v1/entries/{entry.id}"),
    ]
    return {answer.status_code for answer in answers}
