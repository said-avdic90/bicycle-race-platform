from http import HTTPStatus

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.api.dependencies import CurrentTime, DatabaseSession, finish_stages, require
from app.domain.limits import MAX_NOTE_LENGTH
from app.domain.permissions import Permission
from app.domain.types import LiveEventKind
from app.services.live_events import EventData, add_event, change_event, delete_event

router = APIRouter(
    dependencies=[Depends(require(Permission.RECORD_LIVE_EVENTS)), Depends(finish_stages)]
)


class NewEvent(BaseModel):
    kind: LiveEventKind
    entry_ids: list[int]
    # Empty means where the riders are now, or the first rider if there are none.
    kilometre: float | None = Field(ge=0, allow_inf_nan=False)
    note: str | None = Field(max_length=MAX_NOTE_LENGTH)

    def data(self) -> EventData:
        note = self.note.strip() if self.note else None
        return EventData(self.kind, self.entry_ids, self.kilometre, note or None)


class EventChange(NewEvent):
    # The version of the event the user saw. A newer one means someone else has changed it.
    version: int


@router.post("/stages/{stage_id}/events", status_code=HTTPStatus.NO_CONTENT)
def post_event(stage_id: int, event: NewEvent, session: DatabaseSession, now: CurrentTime) -> None:
    add_event(session, stage_id, event.data(), now)


@router.patch("/events/{event_id}", status_code=HTTPStatus.NO_CONTENT)
def patch_event(
    event_id: int, change: EventChange, session: DatabaseSession, now: CurrentTime
) -> None:
    change_event(session, event_id, version=change.version, data=change.data(), now=now)


@router.delete("/events/{event_id}", status_code=HTTPStatus.NO_CONTENT)
def remove_event(event_id: int, version: int, session: DatabaseSession) -> None:
    delete_event(session, event_id, version=version)
