"""What the tests of decisions and corrections have in common."""

from typing import Any

from conftest import sign_in
from factories import entry_id
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.domain.types import Role, WaypointKind
from app.models import Edition, Stage, Waypoint, WaypointResult


def confirm(browser: TestClient, stage: Stage, version: int | None = None) -> int:
    body = {"version": version or stage.version}
    return browser.post(f"/api/v1/stages/{stage.id}/confirm", json=body).status_code


def reopen(
    browser: TestClient, stage: Stage, reason: str = "Wrong photo finish", version: int = 0
) -> int:
    body = {"version": version or stage.version, "reason": reason}
    return browser.post(f"/api/v1/stages/{stage.id}/reopen", json=body).status_code


def correct(
    browser: TestClient,
    stage: Stage,
    rider: str,
    status: str = "FINISHED",
    *,
    time: float | None = None,
    position: int | None = None,
    reason: str = "Photo finish",
    version: int | None = None,
) -> int:
    body = {
        "version": version or stage.version,
        "status": status,
        "time_seconds": time,
        "position": position,
        "reason": reason,
    }
    path = f"/api/v1/stages/{stage.id}/results/{entry_id(stage.edition, rider)}"
    return browser.patch(path, json=body).status_code


def place_at(
    browser: TestClient,
    waypoint: Waypoint,
    stage: Stage,
    rider: str,
    position: int | None,
    reason: str = "Video review",
) -> int:
    body = {"version": stage.version, "position": position, "reason": reason}
    path = f"/api/v1/waypoints/{waypoint.id}/results/{entry_id(stage.edition, rider)}"
    return browser.patch(path, json=body).status_code


def decisions(browser: TestClient, stage: Stage) -> list[dict[str, Any]]:
    return browser.get(f"/api/v1/stages/{stage.id}/decisions").json()


def standings(browser: TestClient, edition: Edition) -> dict[str, Any]:
    return browser.get(f"/api/v1/editions/{edition.id}/classifications").json()


def order_of(answer: dict[str, Any]) -> list[tuple[str, int | str]]:
    """Riders of a result with their position, or with their status if they have none."""
    return [
        (row["entry"]["rider_name"], row["position"] or row["status"]) for row in answer["results"]
    ]


def provisional_order(browser: TestClient, stage: Stage) -> list[tuple[str, int | str]]:
    return order_of(browser.get(f"/api/v1/stages/{stage.id}/provisional").json())


def public_order(browser: TestClient, stage: Stage) -> list[tuple[str, int | str]]:
    return order_of(browser.get(f"/api/v1/stages/{stage.id}").json())


def add_sprint(session: Session, stage: Stage, *riders: str) -> Waypoint:
    """Add a sprint with its order."""
    sprint = Waypoint(stage_id=stage.id, kind=WaypointKind.SPRINT, kilometre=40.0)
    session.add(sprint)
    session.flush()
    for position, rider in enumerate(riders, start=1):
        session.add(
            WaypointResult(
                waypoint_id=sprint.id, entry_id=entry_id(stage.edition, rider), position=position
            )
        )
    session.flush()
    session.expire_all()
    return sprint


def role_browser(app: FastAPI, session: Session, tour: Edition, role: Role | None) -> TestClient:
    entry = tour.entries[0]
    links = {
        Role.RIDER: {"rider_id": entry.rider_id},
        Role.TEAM_STAFF: {"team_id": entry.team_id},
    }
    return sign_in(app, session, role, **links.get(role, {})) if role else TestClient(app)
