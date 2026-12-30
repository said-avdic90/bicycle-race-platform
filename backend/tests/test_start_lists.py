"""Adding teams and riders to a race and removing them, through the API."""

from datetime import date

import pytest
from conftest import CurrentTime
from fastapi.testclient import TestClient
from live_helpers import ONE_DAY
from review_helpers import standings
from setup_helpers import add_entries, create_tour, own_race, publish
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.domain.bib_numbers import next_bib_number
from app.domain.types import RiderType
from app.models import Edition, Rider, Team

AURORA, BASALT = 1, 2
UNKNOWN_ID = 999_999


def add_team(session: Session, name: str, *riders: str) -> Team:
    team = Team(name=name, country_code="BE")
    session.add(team)
    session.flush()
    for rider in riders:
        add_rider(session, rider, team)
    return team


def add_rider(session: Session, name: str, team: Team | None) -> Rider:
    rider = Rider(
        name=name,
        birth_date=date(1996, 1, 1),
        type=RiderType.CLIMBER,
        current_team_id=team.id if team else None,
        country_code="CZ",
    )
    session.add(rider)
    session.flush()
    return rider


def start_list(browser: TestClient, edition_id: int) -> list[tuple[int, str, str]]:
    return [
        (entry["bib_number"], entry["rider_name"], entry["team_name"])
        for entry in own_race(browser, edition_id)["start_list"]
    ]


def remove(browser: TestClient, edition_id: int, rider: str) -> int:
    entry_id = next(
        entry["id"]
        for entry in own_race(browser, edition_id)["start_list"]
        if entry["rider_name"] == rider
    )
    return browser.delete(f"/api/v1/entries/{entry_id}").status_code


# Bib numbers


@pytest.mark.parametrize(
    ("used", "team", "expected"),
    [
        ({}, AURORA, 1),
        ({1: AURORA, 2: AURORA}, AURORA, 3),
        ({1: AURORA}, BASALT, 11),
        # The number of a rider who was removed is free again.
        ({1: AURORA, 3: AURORA, 11: BASALT}, AURORA, 2),
        ({11: BASALT}, BASALT, 12),
        ({11: BASALT}, AURORA, 1),
        # An eleventh rider starts another ten.
        ({**dict.fromkeys(range(1, 11), AURORA), 11: BASALT}, AURORA, 21),
        ({**dict.fromkeys(range(1, 11), AURORA), 21: AURORA}, AURORA, 22),
    ],
)
def test_RACE_8_every_team_has_its_own_ten(used: dict[int, int], team: int, expected: int) -> None:
    assert next_bib_number(used, team) == expected


# Adding and removing


def test_RACE_6_team_comes_with_its_current_riders(organiser: TestClient, session: Session) -> None:
    aurora = add_team(session, "Aurora", "A", "B")
    basalt = add_team(session, "Basalt", "C", "D")
    add_rider(session, "Without a team", None)
    edition_id = create_tour(organiser, "2026-07-01")

    assert add_entries(organiser, edition_id, team_id=aurora.id) == 204
    assert add_entries(organiser, edition_id, team_id=basalt.id) == 204
    assert start_list(organiser, edition_id) == [
        (1, "A", "Aurora"),
        (2, "B", "Aurora"),
        (11, "C", "Basalt"),
        (12, "D", "Basalt"),
    ]

    assert remove(organiser, edition_id, "A") == 204
    assert [name for _, name, _ in start_list(organiser, edition_id)] == ["B", "C", "D"]


def test_RACE_6_adding_a_team_again_adds_only_the_missing_riders(
    organiser: TestClient, session: Session
) -> None:
    aurora = add_team(session, "Aurora", "A", "B", "C")
    edition_id = create_tour(organiser, "2026-07-01")
    add_entries(organiser, edition_id, team_id=aurora.id)
    remove(organiser, edition_id, "B")

    assert add_entries(organiser, edition_id, team_id=aurora.id) == 204
    assert add_entries(organiser, edition_id, team_id=aurora.id) == 409

    assert start_list(organiser, edition_id) == [
        (1, "A", "Aurora"),
        (2, "B", "Aurora"),
        (3, "C", "Aurora"),
    ]


def test_RACE_7_single_rider_comes_with_the_current_team(
    organiser: TestClient, session: Session
) -> None:
    rider = add_rider(session, "A", add_team(session, "Aurora"))
    without_team = add_rider(session, "B", None)
    edition_id = create_tour(organiser, "2026-07-01")

    assert add_entries(organiser, edition_id, rider_id=rider.id) == 204
    assert add_entries(organiser, edition_id, rider_id=without_team.id) == 409

    assert start_list(organiser, edition_id) == [(1, "A", "Aurora")]


def test_RACE_8_rider_appears_once(organiser: TestClient, session: Session) -> None:
    aurora = add_team(session, "Aurora")
    rider = add_rider(session, "A", aurora)
    edition_id = create_tour(organiser, "2026-07-01")
    add_entries(organiser, edition_id, rider_id=rider.id)

    assert add_entries(organiser, edition_id, rider_id=rider.id) == 409
    assert add_entries(organiser, edition_id, team_id=aurora.id) == 409

    assert start_list(organiser, edition_id) == [(1, "A", "Aurora")]


def test_RACE_9_transfer_does_not_change_the_start_list(
    organiser: TestClient, session: Session
) -> None:
    aurora, basalt = add_team(session, "Aurora", "A"), add_team(session, "Basalt", "B")
    edition_id = create_tour(organiser, "2026-07-01")
    add_entries(organiser, edition_id, team_id=aurora.id)

    transferred = session.scalars(select(Rider).where(Rider.name == "A")).one()
    transferred.current_team_id = basalt.id
    session.flush()

    assert start_list(organiser, edition_id) == [(1, "A", "Aurora")]
    # The rider is already there, so the new team brings only its other rider.
    assert add_entries(organiser, edition_id, team_id=basalt.id) == 204
    assert start_list(organiser, edition_id) == [(1, "A", "Aurora"), (11, "B", "Basalt")]


def test_unknown_team_rider_or_entry(organiser: TestClient, session: Session) -> None:
    edition_id = create_tour(organiser, "2026-07-01")

    assert add_entries(organiser, edition_id, team_id=UNKNOWN_ID) == 404
    assert add_entries(organiser, edition_id, rider_id=UNKNOWN_ID) == 404
    assert add_entries(organiser, UNKNOWN_ID, team_id=add_team(session, "Aurora", "A").id) == 404
    assert organiser.delete(f"/api/v1/entries/{UNKNOWN_ID}").status_code == 404
    assert add_entries(organiser, edition_id) == 422
    assert add_entries(organiser, edition_id, team_id=1, rider_id=1) == 422


def test_teams_are_listed_with_their_current_riders(
    organiser: TestClient, client: TestClient, session: Session
) -> None:
    add_team(session, "Basalt", "D", "C")
    add_team(session, "Aurora")
    add_rider(session, "Without a team", None)

    teams = organiser.get("/api/v1/teams").json()

    names = [(team["name"], [rider["name"] for rider in team["riders"]]) for team in teams]
    assert names == [("Aurora", []), ("Basalt", ["C", "D"])]
    assert client.get("/api/v1/teams").status_code == 401


# The whole way


def test_race_from_the_first_draft_to_the_winner(
    organiser: TestClient,
    commissaire: TestClient,
    fan: TestClient,
    session: Session,
    time: CurrentTime,
) -> None:
    """An organiser creates a race, a commissaire runs it and a fan sees who won."""
    teams = [add_team(session, name, *(f"{name} {n}" for n in range(4))) for name in "ABC"]
    edition_id = create_tour(organiser, "2026-07-01")
    (stage,) = own_race(organiser, edition_id)["stages"]
    path = f"/api/v1/stages/{stage['id']}"
    for team in teams:
        add_entries(organiser, edition_id, team_id=team.id)
    remove(organiser, edition_id, "A 0")
    assert commissaire.post(f"{path}/start").status_code == 404

    assert publish(organiser, edition_id) == 204
    assert commissaire.post(f"{path}/start").status_code == 204
    assert add_entries(organiser, edition_id, team_id=teams[0].id) == 409

    time.pass_seconds(ONE_DAY)
    version = commissaire.get(path).json()["version"]
    assert commissaire.post(f"{path}/confirm", json={"version": version}).status_code == 204

    results = fan.get(path).json()["results"]
    page = standings(fan, session.get_one(Edition, edition_id))
    assert len(results) == 11
    assert "A 0" not in {row["entry"]["rider_name"] for row in results}
    assert page["general"][0]["entry"] == results[0]["entry"]
    assert fan.get(f"/api/v1/editions/{edition_id}").json()["status"] == "finished"
