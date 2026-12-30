import type { ComponentProps } from "react";

import { type Decision, useDecisions } from "../api/decisions";
import type { StageDetails } from "../api/races";
import { formatDateTime, formatTime, formatWaypoint, RESULT_STATUS_NAMES } from "../format";
import { Icon } from "./Icon";
import { Log, LogEntry, LogItem, LogQuote } from "./Log";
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
    <Log>
      {decisions.data.map((decision) => (
        <LogItem key={decision.id}>
          <LogEntry {...signOf(decision)}>
            <p className="font-semibold">{decisionText(decision)}</p>
            {decision.entry && <Change decision={decision} />}
            {decision.reason && (
              <LogQuote>
                <span className="sr-only">Reason: </span>
                {decision.reason}
              </LogQuote>
            )}
            <p className="mt-1.5 text-sm text-muted">
              {decision.commissaire_name},{" "}
              <time dateTime={decision.decided_at}>{formatDateTime(decision.decided_at)}</time>
            </p>
          </LogEntry>
        </LogItem>
      ))}
    </Log>
  );
}

function Change({ decision }: { decision: Decision }) {
  return (
    <p className="mt-1.5 flex flex-wrap items-center gap-2 tabular-nums">
      <span className="badge bg-quiet text-muted">
        <span className="sr-only">Before: </span>
        {valueText(decision.old_value)}
      </span>
      <span className="flex items-center gap-2 text-muted">
        <Icon name="arrow-right" />
        <span className="badge bg-primary-soft text-primary">
          <span className="sr-only">After: </span>
          {valueText(decision.new_value)}
        </span>
      </span>
    </p>
  );
}

type Sign = Pick<ComponentProps<typeof LogEntry>, "icon" | "color">;

function signOf({ entry, new_value }: Decision): Sign {
  if (entry !== null) {
    return { icon: "pencil", color: "bg-primary-soft text-primary" };
  }
  return new_value.state === "official"
    ? { icon: "check", color: "bg-success-soft text-success" }
    : { icon: "reset", color: "bg-warning-soft text-warning" };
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
  const place = position ? `Place ${position}` : "No place";
  return time_seconds ? `${place}, ${formatTime(time_seconds)}` : place;
}
