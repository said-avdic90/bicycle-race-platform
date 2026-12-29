import { type FormEvent, useState } from "react";

import { useConfirmStage, useReopenStage } from "../api/decisions";
import type { StageDetails } from "../api/races";
import { ControlPanel, ControlProblem } from "./ControlPanel";
import { ReasonField } from "./ReasonField";
import { StandingsPreview } from "./StandingsPreview";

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
  const hasStandings = stage.edition_type === "multi_stage";

  return (
    <>
      <p className="mb-3">
        Check the result below and correct it if needed. Once you confirm it, everyone sees it
        {hasStandings && " and it counts in the standings"}.
      </p>
      {hasStandings && <StandingsPreview stage={stage} />}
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
        Until you confirm it again, the public does not see this result
        {stage.edition_type === "multi_stage" && ", and the standings stop before this stage"}.
      </p>
      <ReasonField reason={reason} onChange={setReason} />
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
