import { type ReactNode, useState } from "react";

import { useProvisionalResult } from "../api/decisions";
import type { ResultRow, StageDetails } from "../api/races";
import { formatGap, formatTime, RESULT_STATUS_NAMES } from "../format";
import { ErrorMessage, LoadingMessage } from "./Messages";
import { ResultCorrection } from "./ResultCorrection";
import { ResultTable, RiderName } from "./ResultTable";
import { WaypointCorrection } from "./WaypointCorrection";
import { Waypoints } from "./Waypoints";

export function OfficialResult({ stage }: { stage: StageDetails }) {
  return (
    <>
      <h2 className="mb-3 text-xl font-semibold">Result</h2>
      <FullResult results={stage.results} />
      <Waypoints stage={stage} waypoints={stage.waypoints} />
    </>
  );
}

/** What everyone sees between the finish and the confirmation. */
export function UnofficialTopTen({ stage }: { stage: StageDetails }) {
  return (
    <>
      <h2 className="text-xl font-semibold">Unofficial top 10</h2>
      <p className="mb-3 text-muted">
        The commissaire is reviewing the result. It can still change.
      </p>
      <ResultTable caption="Unofficial top 10" valueTitles={["Gap"]} rows={stage.top_ten}>
        {(row) => ({
          key: row.entry.id,
          position: row.position,
          name: <RiderName entry={row.entry} />,
          values: [formatGap(row.gap_seconds)],
        })}
      </ResultTable>
      <Waypoints stage={stage} waypoints={stage.waypoints} />
    </>
  );
}

interface ProvisionalResultProps {
  stage: StageDetails;
  canCorrect: boolean;
}

/** The whole result before the confirmation, for media and commissaires. */
export function ProvisionalResult({ stage, canCorrect }: ProvisionalResultProps) {
  const provisional = useProvisionalResult(stage);

  if (provisional.isPending) {
    return <LoadingMessage>Loading the result…</LoadingMessage>;
  }
  if (provisional.isLoadingError) {
    return <ErrorMessage error={provisional.error} />;
  }
  const { results, waypoints, absent_entry_ids: absentIds } = provisional.data;
  const riders = results.map((row) => row.entry).filter((entry) => !absentIds.includes(entry.id));
  return (
    <>
      <h2 className="text-xl font-semibold">Unofficial result</h2>
      <p className="mb-3 text-muted">
        Only media and commissaires see all of it before it is confirmed.
      </p>
      {canCorrect ? (
        <CorrectableResult stage={stage} results={results} absentIds={absentIds} />
      ) : (
        <FullResult results={results} />
      )}
      <Waypoints
        stage={stage}
        waypoints={waypoints}
        correction={
          canCorrect
            ? (waypoint) => <WaypointCorrection stage={stage} waypoint={waypoint} riders={riders} />
            : undefined
        }
      />
    </>
  );
}

interface CorrectableResultProps {
  stage: StageDetails;
  results: ResultRow[];
  /** Riders who did not ride the stage have nothing to correct. */
  absentIds: number[];
}

function CorrectableResult({ stage, results, absentIds }: CorrectableResultProps) {
  const [openEntryId, setOpenEntryId] = useState<number | null>(null);
  const close = () => setOpenEntryId(null);

  return (
    <FullResult
      results={results}
      action={({ entry }) =>
        !absentIds.includes(entry.id) && (
          <button
            type="button"
            className="button-link"
            aria-label={`Correct ${entry.rider_name}`}
            aria-expanded={entry.id === openEntryId}
            onClick={() => setOpenEntryId(entry.id === openEntryId ? null : entry.id)}
          >
            Correct
          </button>
        )
      }
      details={(row) =>
        row.entry.id === openEntryId && <ResultCorrection stage={stage} row={row} onClose={close} />
      }
    />
  );
}

interface FullResultProps {
  results: ResultRow[];
  action?: (row: ResultRow) => ReactNode;
  details?: (row: ResultRow) => ReactNode;
}

function FullResult({ results, action, details }: FullResultProps) {
  return (
    <ResultTable caption="Result" valueTitles={["Time", "Gap"]} rows={results}>
      {(row) => ({
        key: row.entry.id,
        position: row.position ?? "–",
        name: (
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <div>
              <RiderName entry={row.entry} />
              {row.status !== "FINISHED" && (
                <span className="badge bg-quiet text-muted @md:ml-2">
                  {RESULT_STATUS_NAMES[row.status]}
                </span>
              )}
            </div>
            {action?.(row)}
          </div>
        ),
        values: [
          row.time_seconds === null ? "" : formatTime(row.time_seconds),
          row.gap_seconds === null ? "" : formatGap(row.gap_seconds),
        ],
        details: details?.(row),
      })}
    </ResultTable>
  );
}
