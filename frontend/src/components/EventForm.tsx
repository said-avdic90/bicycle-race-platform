import { type FormEvent, type ReactNode, useState } from "react";

import type { EventData, LiveEvent, LiveEventKind } from "../api/liveEvents";
import { type EditionDetails, type StageDetails, useEdition } from "../api/races";
import { EVENT_NAMES } from "../format";
import { MAX_NOTE_LENGTH } from "../limits";
import { Icon } from "./Icon";
import { ErrorMessage } from "./Messages";
import { RiderPicker } from "./RiderPicker";

const KINDS: LiveEventKind[] = ["attack", "crash", "abandon", "note"];

interface EventFormProps {
  stage: StageDetails;
  /** The event to change. Without it, the form is for a new one. */
  event?: LiveEvent;
  submitLabel: string;
  isSaving: boolean;
  error: Error | null;
  /** Calls the second argument once the event is saved. */
  onSubmit: (event: EventData, onSaved: () => void) => void;
  children?: ReactNode;
}

export function EventForm(props: EventFormProps) {
  const { stage, event, submitLabel, isSaving, error, onSubmit, children } = props;
  const edition = useEdition(String(stage.edition_id));
  const [kind, setKind] = useState<LiveEventKind>(event?.kind ?? "attack");
  const [chosen, setChosen] = useState(event?.entries.map((entry) => entry.id) ?? []);
  const [kilometre, setKilometre] = useState(event ? String(event.kilometre) : "");
  const [note, setNote] = useState(event?.note ?? "");
  const needsRiders = kind === "attack" || kind === "abandon";

  const submit = (submitted: FormEvent) => {
    submitted.preventDefault();
    const data = {
      kind,
      entry_ids: chosen,
      kilometre: kilometre === "" ? null : Number(kilometre),
      note,
    };
    onSubmit(data, () => {
      setChosen([]);
      setKilometre("");
      setNote("");
    });
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <KindChoice kind={kind} onChange={setKind} />
      {kind === "abandon" && (
        <p className="text-sm">
          {stage.state === "live"
            ? "The rider leaves the race and gets the status DNF."
            : "The stage is over, so this does not change the result."}
        </p>
      )}
      {edition.isLoadingError ? (
        <ErrorMessage error={edition.error} />
      ) : (
        <RiderPicker
          label={needsRiders ? "Riders" : "Riders (optional)"}
          riders={edition.data ? findRidersOf(stage, edition.data) : []}
          isLoading={edition.isPending}
          chosen={chosen}
          onChange={setChosen}
        />
      )}
      <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
        <label className="block font-medium">
          Kilometre
          <input
            type="number"
            min={0}
            max={stage.distance_km}
            step={0.1}
            placeholder="Now"
            className="text-field mt-1 w-full"
            value={kilometre}
            onChange={(changed) => setKilometre(changed.target.value)}
          />
        </label>
        <label className="block font-medium">
          {kind === "note" ? "Note" : "Note (optional)"}
          <input
            type="text"
            maxLength={MAX_NOTE_LENGTH}
            required={kind === "note"}
            className="text-field mt-1 w-full"
            value={note}
            onChange={(changed) => setNote(changed.target.value)}
          />
        </label>
      </div>
      <p className="-mt-2 text-sm text-muted">
        Without a kilometre, the event is where its riders are now.
      </p>
      {error && (
        <p role="alert" className="text-danger">
          {error.message}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="button-primary" disabled={isSaving}>
          {submitLabel}
        </button>
        {children}
      </div>
    </form>
  );
}

function KindChoice(props: { kind: LiveEventKind; onChange: (kind: LiveEventKind) => void }) {
  return (
    <fieldset className="grid grid-cols-4 gap-2">
      <legend className="sr-only">Kind of event</legend>
      {KINDS.map((kind) => (
        <button
          key={kind}
          type="button"
          aria-pressed={kind === props.kind}
          className="button-choice flex-col gap-1 px-1 text-sm"
          onClick={() => props.onChange(kind)}
        >
          <Icon name={kind} />
          {EVENT_NAMES[kind]}
        </button>
      ))}
    </fieldset>
  );
}

/** Everyone on the start list who had not left the race before this stage. */
function findRidersOf(stage: StageDetails, edition: EditionDetails) {
  return edition.start_list
    .filter((row) => row.left_on_stage === null || row.left_on_stage >= stage.number)
    .map((row) => row.entry);
}
