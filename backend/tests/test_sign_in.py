from datetime import UTC, datetime, timedelta

import pytest
from factories import PASSWORD, make_account
from fastapi import FastAPI
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.dependencies import SESSION_COOKIE, get_current_time
from app.domain.types import Role
from app.models import Account, AccountSession
from app.services.demo_users import DEMO_PASSWORD
from app.services.passwords import hash_password, verify_password

GUEST = {"account": None}


@pytest.fixture
def fan(session: Session) -> Account:
    account = make_account(Role.FAN, name="Fan")
    session.add(account)
    session.flush()
    return account


def post_credentials(client: TestClient, username: str, password: str) -> Response:
    return client.post("/api/v1/session", json={"username": username, "password": password})


def sign_in(client: TestClient, account: Account) -> str:
    response = post_credentials(client, account.username, PASSWORD)
    assert response.status_code == 204
    return response.headers["set-cookie"]


def current(client: TestClient) -> dict[str, object]:
    return client.get("/api/v1/session").json()


def test_DEMO_3_sign_in_with_username_and_password(client: TestClient, fan: Account) -> None:
    assert current(client) == GUEST

    sign_in(client, fan)

    assert current(client) == {"account": {"id": fan.id, "name": "Fan", "role": "fan"}}


def test_wrong_password_and_unknown_username_get_the_same_refusal(
    client: TestClient, fan: Account
) -> None:
    wrong_password = post_credentials(client, fan.username, PASSWORD + "x")
    unknown_username = post_credentials(client, "nobody", PASSWORD)

    assert wrong_password.status_code == unknown_username.status_code == 401
    assert wrong_password.json() == {"detail": "The username or password is not correct."}
    assert unknown_username.json() == wrong_password.json()
    assert current(client) == GUEST


def test_refused_sign_in_keeps_the_current_session(client: TestClient, fan: Account) -> None:
    sign_in(client, fan)

    post_credentials(client, fan.username, "wrong")

    assert current(client) != GUEST


def test_DEMO_3_listed_demo_user_can_sign_in(client: TestClient, session: Session) -> None:
    account = make_account(Role.MEDIA, name="Media")
    account.password_hash = hash_password(DEMO_PASSWORD)
    session.add(account)
    session.flush()

    [demo_user] = client.get("/api/v1/demo-users").json()

    assert (demo_user["name"], demo_user["role"]) == ("Media", "media")
    response = post_credentials(client, demo_user["username"], demo_user["password"])
    assert response.status_code == 204


def test_same_password_is_stored_differently_every_time() -> None:
    first, second = hash_password(PASSWORD), hash_password(PASSWORD)

    assert first != second
    assert PASSWORD not in first
    assert verify_password(PASSWORD, first)
    assert verify_password(PASSWORD, second)


def test_sign_out_ends_the_session_on_the_server(client: TestClient, fan: Account) -> None:
    sign_in(client, fan)
    stolen = client.cookies[SESSION_COOKIE]

    assert client.delete("/api/v1/session").status_code == 204
    assert current(client) == GUEST

    client.cookies.set(SESSION_COOKIE, stolen)
    assert current(client) == GUEST


def test_signing_in_again_replaces_the_old_session(
    client: TestClient, session: Session, fan: Account
) -> None:
    media = make_account(Role.MEDIA, name="Media")
    session.add(media)
    session.flush()

    sign_in(client, fan)
    sign_in(client, media)

    assert current(client)["account"]["name"] == "Media"
    assert len(session.scalars(select(AccountSession)).all()) == 1


def test_session_expires_after_seven_days(app: FastAPI, client: TestClient, fan: Account) -> None:
    start = datetime(2026, 6, 1, 12, 0, tzinfo=UTC)
    app.dependency_overrides[get_current_time] = lambda: start
    sign_in(client, fan)
    cookie = {"Cookie": f"{SESSION_COOKIE}={client.cookies[SESSION_COOKIE]}"}

    app.dependency_overrides[get_current_time] = lambda: start + timedelta(days=7, seconds=-1)
    assert client.get("/api/v1/session", headers=cookie).json() != GUEST
    app.dependency_overrides[get_current_time] = lambda: start + timedelta(days=7)
    assert client.get("/api/v1/session", headers=cookie).json() == GUEST


def test_made_up_token_is_a_guest(client: TestClient, fan: Account) -> None:
    client.cookies.set(SESSION_COOKIE, "made-up")

    assert current(client) == GUEST


def test_database_never_sees_the_token(client: TestClient, session: Session, fan: Account) -> None:
    sign_in(client, fan)

    stored = session.scalars(select(AccountSession.token_hash)).one()
    assert stored != client.cookies[SESSION_COOKIE]


def test_cookie_is_hidden_from_scripts_and_other_sites(client: TestClient, fan: Account) -> None:
    cookie = sign_in(client, fan).lower()

    assert "httponly" in cookie
    assert "samesite=strict" in cookie


def test_cookie_is_secure_over_https(app: FastAPI, fan: Account) -> None:
    assert "; secure" in sign_in(TestClient(app, base_url="https://testserver"), fan).lower()
    assert "; secure" not in sign_in(TestClient(app), fan).lower()
