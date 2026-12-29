import { useState } from "react";

import { type Preview, usePreview } from "../api/decisions";
import type { StageDetails } from "../api/races";
import { formatGap } from "../format";
import { ErrorMessage, LoadingMessage } from "./Messages";
import { RiderLink } from "./ProfileLinks";
import { ResultTable } from "./ResultTable";

const ROWS_AT_FIRST = 5;

/** What the confirmation will change in the general classification. */
export function StandingsPreview({ stage }: { stage: StageDetails }) {
  const preview = usePreview(stage);

  return (
    <section aria-label="Effect on the general classification" className="mb-4">
      <h3 className="font-medium">Effect on the general classification</h3>
      {preview.isPending && <LoadingMessage>Loading the effect…</LoadingMessage>}
      {preview.isError && <ErrorMessage error={preview.error} />}
      {preview.data && <Effect stage={stage} preview={preview.data} />}
    </section>
  );
}

function Effect({ stage, preview }: { stage: StageDetails; preview: Preview }) {
  const [showsAll, setShowsAll] = useState(false);
  const { general, leaving, stages_before, stages_after } = preview;

  if (stages_after < stage.number) {
    return (
      <p className="text-sm text-slate-600">
        The standings stay the same until every earlier stage is official.
      </p>
    );
  }
  return (
    <>
      <p className="mb-2 text-sm text-slate-600">
        {stages_before === 0
          ? `The standings after stage ${stages_after}. The public sees none now.`
          : `The standings after stage ${stages_after}, compared with those after stage ${stages_before}.`}
      </p>
      <ResultTable
        caption="General classification after the confirmation"
        valueTitles={["Before", "Gap"]}
        rows={showsAll ? general : general.slice(0, ROWS_AT_FIRST)}
      >
        {(row) => ({
          key: row.entry.id,
          position: row.position,
          name: <RiderLink id={row.entry.rider_id} name={row.entry.rider_name} />,
          values: [
            <OldPosition key="before" position={row.position} oldPosition={row.old_position} />,
            formatGap(row.gap_seconds),
          ],
        })}
      </ResultTable>
      {general.length > ROWS_AT_FIRST && (
        <button
          type="button"
          className="button-secondary mt-2"
          aria-expanded={showsAll}
          onClick={() => setShowsAll(!showsAll)}
        >
          {showsAll ? `Show the first ${ROWS_AT_FIRST}` : `Show all ${general.length} riders`}
        </button>
      )}
      {leaving.length > 0 && (
        <p className="mt-2">
          No longer in the classification:{" "}
          {leaving.map((rider) => `${rider.entry.rider_name} (was ${rider.old_position})`).join(", ")}
        </p>
      )}
    </>
  );
}

function OldPosition(props: { position: number; oldPosition: number | null }) {
  const { position, oldPosition } = props;

  if (oldPosition === null) {
    return "–";
  }
  if (oldPosition === position) {
    return oldPosition;
  }
  const isUp = position < oldPosition;
  return (
    <>
      <span aria-hidden="true" className={isUp ? "text-green-800" : "text-red-800"}>
        {isUp ? "▲" : "▼"}
      </span>
      <span className="sr-only">{isUp ? "Up from" : "Down from"}</span> {oldPosition}
    </>
  );
}
