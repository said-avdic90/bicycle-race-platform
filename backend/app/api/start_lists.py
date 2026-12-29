from http import HTTPStatus

from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict

from app.api.dependencies import DatabaseSession, SignedInAccount, require
from app.api.schemas import RiderSummary, TeamSummary
from app.domain.permissions import Permission
from app.services.start_lists import add_rider, add_team, find_teams, remove_entry

router = APIRouter()
own_races = Depends(require(Permission.MANAGE_OWN_RACES))


class TeamWithRiders(TeamSummary):
    riders: list[RiderSummary]


class NewTeam(BaseModel):
    """A whole team, with all its current riders."""

    model_config = ConfigDict(extra="forbid")

    team_id: int


class NewRider(BaseModel):
    """One rider, with their current team."""

    model_config = ConfigDict(extra="forbid")

    rider_id: int


@router.get("/teams", dependencies=[Depends(require(Permission.SEE_PROFILES))])
def get_teams(session: DatabaseSession) -> list[TeamWithRiders]:
    return [
        TeamWithRiders(
            id=team.id,
            name=team.name,
            riders=[RiderSummary.model_validate(rider) for rider in riders],
        )
        for team, riders in find_teams(session).items()
    ]


@router.post(
    "/editions/{edition_id}/entries", dependencies=[own_races], status_code=HTTPStatus.NO_CONTENT
)
def post_entries(
    edition_id: int, new: NewTeam | NewRider, session: DatabaseSession, account: SignedInAccount
) -> None:
    if isinstance(new, NewTeam):
        add_team(session, account.id, edition_id, new.team_id)
    else:
        add_rider(session, account.id, edition_id, new.rider_id)


@router.delete("/entries/{entry_id}", dependencies=[own_races], status_code=HTTPStatus.NO_CONTENT)
def delete_entry(entry_id: int, session: DatabaseSession, account: SignedInAccount) -> None:
    remove_entry(session, account.id, entry_id)
