import { useProvisionalResult } from "../api/decisions";
import type { StageDetails } from "../api/races";
import { formatGap, formatTime, RESULT_STATUS_NAMES } from "../format";
import { ErrorMessage, LoadingMessage } from "./Messages";
import { ResultTable, RiderName } from "./ResultTable";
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
      <p className="mb-3 text-slate-600">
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

/** The whole result before the confirmation, for media and commissaires. */
export function ProvisionalResult({ stage }: { stage: StageDetails }) {
  const provisional = useProvisionalResult(stage);

  if (provisional.isPending) {
    return <LoadingMessage>Loading the result…</LoadingMessage>;
  }
  if (provisional.isError) {
    return <ErrorMessage error={provisional.error} />;
  }
  return (
    <>
      <h2 className="text-xl font-semibold">Unofficial result</h2>
      <p className="mb-3 text-slate-600">
        Only media and commissaires see all of it before it is confirmed.
      </p>
      <FullResult results={provisional.data.results} />
      <Waypoints stage={stage} waypoints={provisional.data.waypoints} />
    </>
  );
}

function FullResult({ results }: { results: StageDetails["results"] }) {
  return (
    <ResultTable caption="Result" valueTitles={["Time", "Gap"]} rows={results}>
      {(row) => ({
        key: row.entry.id,
        position: row.position ?? "–",
        name: (
          <>
            <RiderName entry={row.entry} />
            {row.status !== "FINISHED" && (
              <span className="block text-sm font-medium">{RESULT_STATUS_NAMES[row.status]}</span>
            )}
          </>
        ),
        values: [
          row.time_seconds === null ? "" : formatTime(row.time_seconds),
          row.gap_seconds === null ? "" : formatGap(row.gap_seconds),
        ],
      })}
    </ResultTable>
  );
}
