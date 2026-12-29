import { type FormEvent, useState } from "react";

import { useCorrectWaypoint } from "../api/decisions";
import type { EntrySummary, StageDetails, WaypointDetails } from "../api/races";
import { formatWaypoint } from "../format";
import { ControlProblem } from "./ControlPanel";
import { ReasonField } from "./ReasonField";
import { RiderPicker } from "./RiderPicker";

interface WaypointCorrectionProps {
  stage: StageDetails;
  waypoint: WaypointDetails;
  /** Everyone who took part in the stage. */
  riders: EntrySummary[];
}

/** Where a commissaire changes the order at a sprint or climb, one rider at a time. */
export function WaypointCorrection(props: WaypointCorrectionProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (isOpen) {
    return <CorrectionForm {...props} onClose={() => setIsOpen(false)} />;
  }
  return (
    <button
      type="button"
      className="button-secondary mt-4"
      aria-label={`Correct the order: ${formatWaypoint(props.waypoint)}, ${props.waypoint.kilometre} km`}
      onClick={() => setIsOpen(true)}
    >
      Correct the order
    </button>
  );
}

function CorrectionForm(props: WaypointCorrectionProps & { onClose: () => void }) {
  const { stage, waypoint, riders, onClose } = props;
  // The stage as it was when the form was opened, so that a later change is not overwritten.
  const [openedStage] = useState(stage);
  const correct = useCorrectWaypoint(openedStage, waypoint.id);
  const [entryId, setEntryId] = useState<number>();
  const [place, setPlace] = useState("");
  const [hasNoPlace, setHasNoPlace] = useState(false);
  const [reason, setReason] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (entryId !== undefined) {
      const position = hasNoPlace ? null : Number(place);
      correct.mutate({ entryId, position, reason }, { onSuccess: onClose });
    }
  };

  return (
    <form
      onSubmit={submit}
      className="mt-4 grid gap-4 rounded-md border border-primary-line bg-primary-soft p-4"
    >
      <RiderPicker
        label="Rider"
        riders={riders}
        chosen={entryId === undefined ? [] : [entryId]}
        // Only one rider is corrected at a time, so the last choice counts.
        onChange={(chosen) => setEntryId(chosen.at(-1))}
      />
      {entryId !== undefined && (
        <>
          <label className="block font-medium">
            New place
            <input
              type="number"
              min={1}
              required={!hasNoPlace}
              disabled={hasNoPlace}
              className="text-field mt-1 w-full disabled:bg-page"
              value={hasNoPlace ? "" : place}
              onChange={(event) => setPlace(event.target.value)}
            />
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={hasNoPlace}
              onChange={(event) => setHasNoPlace(event.target.checked)}
            />
            No place: take the rider out of the order
          </label>
          <ReasonField reason={reason} onChange={setReason} />
        </>
      )}
      <div className="flex flex-wrap gap-3">
        {entryId !== undefined && (
          <button type="submit" className="button-primary" disabled={correct.isPending}>
            Save correction
          </button>
        )}
        <button type="button" className="button-secondary" onClick={onClose}>
          Cancel
        </button>
      </div>
      <ControlProblem error={correct.error} />
    </form>
  );
}
