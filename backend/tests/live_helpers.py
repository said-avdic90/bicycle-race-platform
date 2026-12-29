"""What the tests of a live stage have in common."""

from string import ascii_uppercase

from fastapi.testclient import TestClient

from app.models import Stage

RIDERS = ascii_uppercase[:12]
# Longer than any stage takes at the slowest speed.
ONE_DAY = 24 * 60 * 60


def start(browser: TestClient, stage: Stage) -> int:
    return browser.post(f"/api/v1/stages/{stage.id}/start").status_code


def set_clock(
    browser: TestClient, stage: Stage, *, is_running: bool, speed: int, version: int | None = None
) -> int:
    change = {
        "version": version or page_of(browser, stage)["version"],
        "is_running": is_running,
        "speed": speed,
    }
    return browser.patch(f"/api/v1/stages/{stage.id}/clock", json=change).status_code


def page_of(browser: TestClient, stage: Stage) -> dict:
    return browser.get(f"/api/v1/stages/{stage.id}").json()
