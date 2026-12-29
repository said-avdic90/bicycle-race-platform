import type { StageSummary } from "../api/races";
import { STAGE_STATE_NAMES } from "../format";

const COLORS: Record<StageSummary["state"], string> = {
  scheduled: "text-muted",
  live: "font-semibold text-danger",
  provisional: "font-semibold text-warning",
  official: "font-semibold text-success",
};

/** The state in words. The color only supports it. */
export function StageState({ state }: { state: StageSummary["state"] }) {
  return <span className={COLORS[state]}>{STAGE_STATE_NAMES[state]}</span>;
}
