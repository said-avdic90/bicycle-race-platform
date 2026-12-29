import { type FormEvent, useState } from "react";

import { useConfirmStage, useReopenStage } from "../api/decisions";
import type { StageDetails } from "../api/races";
import { ControlPanel, ControlProblem } from "./ControlPanel";

const MAX_REASON_LENGTH = 500;

/** Where a commissaire makes a result official, or takes that back. */
export function ResultDecision({ stage }: { stage: StageDetails }) {
  return (
    <ControlPanel title="Result review">
      {stage.state === "provisional" ? <Confirm stage={stage} /> : <Reopen stage={stage} />}
    </ControlPanel>
  );
}

function Confirm({ stage }: { stage: StageDetails }) {
  const confirm = useConfirmStage(stage);

  return (
    <>
      <p className="mb-3">
        Check the result below. Once you confirm it, everyone sees it and it counts in the
        standings.
      </p>
      <button
        type="button"
        className="button-primary"
        disabled={confirm.isPending}
        onClick={() => confirm.mutate(undefined)}
      >
        Confirm official result
      </button>
      <ControlProblem error={confirm.error} />
    </>
  );
}

function Reopen({ stage }: { stage: StageDetails }) {
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");
  const reopen = useReopenStage(stage);

  if (!isOpen) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p>The result is official. Reopen the stage only to correct a mistake.</p>
        <button type="button" className="button-secondary" onClick={() => setIsOpen(true)}>
          Reopen the stage
        </button>
      </div>
    );
  }
  const submit = (event: FormEvent) => {
    event.preventDefault();
    reopen.mutate(reason);
  };
  return (
    <form onSubmit={submit} className="grid gap-3">
      <p>
        Until you confirm it again, the public does not see this result, and the standings stop
        before this stage.
      </p>
      <label className="block font-medium">
        Reason
        <input
          type="text"
          required
          maxLength={MAX_REASON_LENGTH}
          className="text-field mt-1 w-full"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="button-primary" disabled={reopen.isPending}>
          Reopen
        </button>
        <button type="button" className="button-secondary" onClick={() => setIsOpen(false)}>
          Cancel
        </button>
      </div>
      <ControlProblem error={reopen.error} />
    </form>
  );
}
