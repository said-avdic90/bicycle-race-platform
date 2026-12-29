import { type FormEvent, useState } from "react";

import { useCorrectResult } from "../api/decisions";
import type { ResultRow, ResultStatus, StageDetails } from "../api/races";
import { formatTime, parseTime, RESULT_STATUS_NAMES, TIME_PATTERN } from "../format";
import { ControlProblem } from "./ControlPanel";
import { ReasonField } from "./ReasonField";

const STATUSES = Object.keys(RESULT_STATUS_NAMES) as ResultStatus[];

interface ResultCorrectionProps {
  stage: StageDetails;
  row: ResultRow;
  onClose: () => void;
}

/** The form for the status, time and position of one rider. */
export function ResultCorrection({ stage, row, onClose }: ResultCorrectionProps) {
  // The stage as it was when the form was opened, so that a later change is not overwritten.
  const [openedStage] = useState(stage);
  const correct = useCorrectResult(openedStage, row.entry.id);
  const [status, setStatus] = useState(row.status);
  const [time, setTime] = useState(row.time_seconds === null ? "" : formatTime(row.time_seconds));
  const [position, setPosition] = useState(String(row.position ?? ""));
  const [reason, setReason] = useState("");
  const hasFinished = status === "FINISHED";

  const changeTime = (newTime: string) => {
    setTime(newTime);
    // The old place may not fit the new time.
    setPosition("");
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const correction = {
      status,
      time_seconds: hasFinished ? parseTime(time) : null,
      position: hasFinished && position !== "" ? Number(position) : null,
      reason,
    };
    correct.mutate(correction, { onSuccess: onClose });
  };

  return (
    <form
      onSubmit={submit}
      aria-label={`Correct the result of ${row.entry.rider_name}`}
      className="grid gap-4 border border-primary-line bg-primary-soft p-4"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block font-medium">
          Status
          <select
            // As high as the fields next to it.
            className="text-field mt-1 h-10.5 w-full"
            value={status}
            onChange={(event) => setStatus(event.target.value as ResultStatus)}
          >
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {RESULT_STATUS_NAMES[value]}
              </option>
            ))}
          </select>
        </label>
        {hasFinished && (
          <>
            <label className="block font-medium">
              Time
              <input
                type="text"
                required
                pattern={TIME_PATTERN}
                title="Hours, minutes and seconds, for example 4:03:11"
                placeholder="4:03:11"
                className="text-field mt-1 w-full"
                value={time}
                onChange={(event) => changeTime(event.target.value)}
              />
            </label>
            <label className="block font-medium">
              Position
              <input
                type="number"
                min={1}
                placeholder="By time"
                className="text-field mt-1 w-full"
                value={position}
                onChange={(event) => setPosition(event.target.value)}
              />
            </label>
          </>
        )}
      </div>
      <p className="-mt-2 text-sm text-muted">
        {hasFinished
          ? "Without a position, the rider is placed by time. The others move up or down."
          : "The rider loses the position and the time, and everyone behind moves up."}
      </p>
      <ReasonField reason={reason} onChange={setReason} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="button-primary" disabled={correct.isPending}>
          Save correction
        </button>
        <button type="button" className="button-secondary" onClick={onClose}>
          Cancel
        </button>
      </div>
      <ControlProblem error={correct.error} />
    </form>
  );
}
