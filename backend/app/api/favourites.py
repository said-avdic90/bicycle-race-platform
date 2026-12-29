from http import HTTPStatus

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.api.dependencies import DatabaseSession, SignedInAccount, finish_stages, require
from app.api.schemas import EditionSummary, RiderSummary, TeamSummary, summarise_edition
from app.domain.permissions import Permission
from app.domain.types import FavouriteKind, ResultStatus
from app.services.favourites import (
    Standing,
    find_favourites,
    remove_favourite,
    save_favourite,
)

router = APIRouter(
    prefix="/me/favourites", dependencies=[Depends(require(Permission.SAVE_FAVOURITES))]
)


class FavouriteStanding(BaseModel):
    edition: EditionSummary
    # Zero before the first official result.
    after_stage: int
    # For a rider: in the general classification, or in the result of a one-day race.
    # For a team: in the team classification.
    place: int | None
    # Both are empty for a team, and for a rider who is still in the race.
    left_on_stage: int | None
    left_with_status: ResultStatus | None


class FavouriteRiderRow(BaseModel):
    rider: RiderSummary
    team: TeamSummary | None
    # Empty for a rider who is not in any race.
    standing: FavouriteStanding | None


class FavouriteTeamRow(BaseModel):
    team: TeamSummary
    standing: FavouriteStanding | None


class Favourites(BaseModel):
    riders: list[FavouriteRiderRow]
    teams: list[FavouriteTeamRow]
    races: list[EditionSummary]


@router.get("", dependencies=[Depends(finish_stages)])
def get_favourites(session: DatabaseSession, account: SignedInAccount) -> Favourites:
    favourites = find_favourites(session, account.id)
    return Favourites(
        riders=[
            FavouriteRiderRow(
                rider=RiderSummary.model_validate(favourite.rider),
                team=TeamSummary.model_validate(favourite.team) if favourite.team else None,
                standing=favourite_standing(favourite.standing),
            )
            for favourite in favourites.riders
        ],
        teams=[
            FavouriteTeamRow(
                team=TeamSummary.model_validate(favourite.team),
                standing=favourite_standing(favourite.standing),
            )
            for favourite in favourites.teams
        ],
        races=[summarise_edition(edition) for edition in favourites.races],
    )


def favourite_standing(standing: Standing | None) -> FavouriteStanding | None:
    if standing is None:
        return None
    withdrawal = standing.withdrawal
    return FavouriteStanding(
        edition=summarise_edition(standing.edition),
        after_stage=standing.after_stage,
        place=standing.place,
        left_on_stage=withdrawal.stage_number if withdrawal else None,
        left_with_status=withdrawal.status if withdrawal else None,
    )


@router.put("/{kind}/{favourite_id}", status_code=HTTPStatus.NO_CONTENT)
def put_favourite(
    kind: FavouriteKind, favourite_id: int, session: DatabaseSession, account: SignedInAccount
) -> None:
    save_favourite(session, account.id, kind, favourite_id)


@router.delete("/{kind}/{favourite_id}", status_code=HTTPStatus.NO_CONTENT)
def delete_favourite(
    kind: FavouriteKind, favourite_id: int, session: DatabaseSession, account: SignedInAccount
) -> None:
    remove_favourite(session, account.id, kind, favourite_id)
