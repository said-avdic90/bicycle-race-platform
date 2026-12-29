import { type Decision, useDecisions } from "../api/decisions";
import type { StageDetails } from "../api/races";
import { formatDateTime, formatTime, formatWaypoint, RESULT_STATUS_NAMES } from "../format";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "./Messages";

/** Every decision about the result, for media and commissaires. */
export function DecisionLog({ stage }: { stage: StageDetails }) {
  return (
    <section aria-label="Decision log">
      <h2 className="mt-8 mb-3 text-xl font-semibold">Decision log</h2>
      <Decisions stage={stage} />
    </section>
  );
}

function Decisions({ stage }: { stage: StageDetails }) {
  const decisions = useDecisions(stage);

  if (decisions.isPending) {
    return <LoadingMessage>Loading the decisions…</LoadingMessage>;
  }
  if (decisions.isLoadingError) {
    return <ErrorMessage error={decisions.error} />;
  }
  if (decisions.data.length === 0) {
    return <EmptyMessage>There are no decisions about this stage.</EmptyMessage>;
  }
  return (
    <ol className="rounded-lg bg-white">
      {decisions.data.map((decision) => (
        <li key={decision.id} className="border-b border-slate-200 px-3 py-2 last:border-0">
          <p className="font-medium">{decisionText(decision)}</p>
          {decision.entry && (
            <p>
              Before: {valueText(decision.old_value)}. After: {valueText(decision.new_value)}.
            </p>
          )}
          {decision.reason && <p>Reason: {decision.reason}</p>}
          <p className="text-sm text-slate-600">
            {decision.commissaire_name},{" "}
            <time dateTime={decision.decided_at}>{formatDateTime(decision.decided_at)}</time>
          </p>
        </li>
      ))}
    </ol>
  );
}

function decisionText({ entry, waypoint, new_value }: Decision): string {
  if (entry === null) {
    return new_value.state === "official" ? "Confirmed the result" : "Reopened the stage";
  }
  const place = waypoint ? `${formatWaypoint(waypoint)}, ${waypoint.kilometre} km` : "result";
  return `Corrected ${entry.rider_name}: ${place}`;
}

function valueText({ status, position, time_seconds }: Decision["old_value"]): string {
  if (status && status !== "FINISHED") {
    return RESULT_STATUS_NAMES[status];
  }
  const place = position ? `place ${position}` : "no place";
  return time_seconds ? `${place}, ${formatTime(time_seconds)}` : place;
}
