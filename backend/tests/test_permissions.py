"""Every role against every row of the tables in BUSINESS_RULES.md, section 1."""

from datetime import date

import pytest
from factories import PASSWORD, make_account
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.dependencies import require
from app.domain.permissions import Permission
from app.domain.types import RiderType, Role
from app.models import Rider, Team

COLUMNS = (
    None,
    Role.FAN,
    Role.RIDER,
    Role.TEAM_STAFF,
    Role.MEDIA,
    Role.ORGANISER,
    Role.COMMISSAIRE,
)
# Copied from the rules by hand. The columns are guest, fan, rider, team staff, media,
# organiser and commissaire.
TABLE = {
    Permission.SAVE_FAVOURITES: "- Y - - - - -",
    Permission.MANAGE_OWN_RACES: "- - - - - Y -",
    Permission.RUN_STAGES: "- - - - - - Y",
    Permission.RECORD_LIVE_EVENTS: "- - - - - - Y",
    Permission.CORRECT_RESULTS: "- - - - - - Y",
    Permission.CONFIRM_AND_REOPEN_STAGES: "- - - - - - Y",
    Permission.RESET_DEMO_DATA: "- Y Y Y Y Y Y",
    Permission.SEE_HOME: "Y Y Y Y Y Y Y",
    Permission.SEE_RACES: "- Y Y Y Y Y Y",
    Permission.SEE_PROFILES: "- Y Y Y Y Y Y",
    Permission.SEE_FULL_LIVE_STAGE: "- Y Y Y Y Y Y",
    Permission.SEE_PROVISIONAL_RESULT: "- - - - Y - Y",
    Permission.SEE_DECISION_LOG: "- - - - Y - Y",
    Permission.SEE_EFFECT_OF_CORRECTIONS: "- - - - - - Y",
    Permission.SEE_MY_RACES: "- - Y - - - -",
    Permission.SEE_MY_TEAM: "- - - Y - - -",
}


def test_table_covers_every_permission() -> None:
    assert set(TABLE) == set(Permission)
    assert set(COLUMNS) == {None, *Role}


def sign_in(client: TestClient, session: Session, role: Role) -> None:
    team = Team(name="Test Team", country_code="BE")
    session.add(team)
    session.flush()
    rider = Rider(
        name="Test Rider",
        birth_date=date(2000, 1, 1),
        type=RiderType.SPRINTER,
        current_team_id=team.id,
        country_code="CZ",
    )
    session.add(rider)
    session.flush()
    account = make_account(
        role,
        rider_id=rider.id if role is Role.RIDER else None,
        team_id=team.id if role is Role.TEAM_STAFF else None,
    )
    session.add(account)
    session.flush()
    credentials = {"username": account.username, "password": PASSWORD}
    assert client.post("/api/v1/session", json=credentials).status_code == 204


@pytest.mark.parametrize("role", COLUMNS, ids=lambda role: role or "guest")
def test_ACC_1_server_checks_every_permission(
    app: FastAPI, client: TestClient, session: Session, role: Role | None
) -> None:
    for permission in Permission:
        app.get(f"/test/{permission}", dependencies=[Depends(require(permission))])(lambda: "ok")
    if role:
        sign_in(client, session, role)

    refusal = 403 if role else 401
    for permission, row in TABLE.items():
        expected = 200 if row.split()[COLUMNS.index(role)] == "Y" else refusal
        assert client.get(f"/test/{permission}").status_code == expected, permission
