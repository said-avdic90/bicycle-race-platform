import type { StageSummary } from "../api/races";
import { STAGE_STATE_NAMES } from "../format";

const COLORS: Record<StageSummary["state"], string> = {
  scheduled: "bg-quiet text-muted",
  live: "bg-danger-soft text-danger",
  provisional: "bg-warning-soft text-warning",
  official: "bg-success-soft text-success",
};

interface StageStateProps {
  state: StageSummary["state"];
  isSmall?: boolean;
}

/** The state in words. The color only supports it. */
export function StageState({ state, isSmall = false }: StageStateProps) {
  return (
    <span className={`badge ${COLORS[state]} ${isSmall ? "px-2 text-xs" : ""}`}>
      {state === "live" && (
        <span
          aria-hidden="true"
          className="size-2 rounded-full bg-current motion-safe:animate-pulse"
        />
      )}
      {STAGE_STATE_NAMES[state]}
    </span>
  );
}
