import { useState } from "react";

import { type LiveEvent, useAddEvent, useChangeEvent, useDeleteEvent } from "../api/liveEvents";
import type { StageDetails } from "../api/races";
import { ControlPanel } from "./ControlPanel";
import { EventForm } from "./EventForm";
import { EventText } from "./EventList";

/** Where a commissaire records events and changes them until the result is official. */
export function EventEditor({ stage }: { stage: StageDetails }) {
  return (
    <>
      {stage.state === "live" && (
        <ControlPanel title="Add live event">
          <NewEvent stage={stage} />
        </ControlPanel>
      )}
      <ControlPanel title="Recorded events">
        {stage.events.length === 0 && <p>Nothing has been recorded.</p>}
        <ul>
          {stage.events.map((event) => (
            <li key={event.id} className="border-b border-blue-200 py-3 first:pt-0 last:border-0">
              <RecordedEvent stage={stage} event={event} />
            </li>
          ))}
        </ul>
      </ControlPanel>
    </>
  );
}

function NewEvent({ stage }: { stage: StageDetails }) {
  const add = useAddEvent(stage.id);

  return (
    <EventForm
      stage={stage}
      submitLabel="Add event"
      isSaving={add.isPending}
      error={add.error}
      onSubmit={(event, onSaved) => add.mutate(event, { onSuccess: onSaved })}
    />
  );
}

type Action = "edit" | "delete";

function RecordedEvent({ stage, event }: { stage: StageDetails; event: LiveEvent }) {
  const [action, setAction] = useState<Action | null>(null);
  const close = () => setAction(null);

  if (action === "edit") {
    return <ChangeEvent stage={stage} event={event} onClose={close} />;
  }
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <EventText event={event} />
      {action === "delete" ? (
        <DeleteEvent event={event} onClose={close} />
      ) : (
        <div className="flex gap-2">
          <button type="button" className="button-secondary" onClick={() => setAction("edit")}>
            Edit
          </button>
          <button type="button" className="button-secondary" onClick={() => setAction("delete")}>
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

function ChangeEvent(props: { stage: StageDetails; event: LiveEvent; onClose: () => void }) {
  // The version from the moment the form was opened, so that a later change is not overwritten.
  const [event] = useState(props.event);
  const change = useChangeEvent(event);

  return (
    <EventForm
      stage={props.stage}
      event={event}
      submitLabel="Save"
      isSaving={change.isPending}
      error={change.error}
      onSubmit={(changed) => change.mutate(changed, { onSuccess: props.onClose })}
    >
      <button type="button" className="button-secondary" onClick={props.onClose}>
        Cancel
      </button>
    </EventForm>
  );
}

function DeleteEvent({ event, onClose }: { event: LiveEvent; onClose: () => void }) {
  const remove = useDeleteEvent(event.id);

  return (
    <div role="group" aria-label="Delete this event?" className="flex flex-wrap items-center gap-2">
      <span>Delete this event?</span>
      <button
        type="button"
        className="button-primary"
        disabled={remove.isPending}
        onClick={() => remove.mutate(undefined)}
      >
        Delete
      </button>
      <button type="button" className="button-secondary" onClick={onClose}>
        Keep
      </button>
      {remove.error && (
        <p role="alert" className="w-full text-red-900">
          {remove.error.message}
        </p>
      )}
    </div>
  );
}
