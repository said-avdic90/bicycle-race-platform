import type { StageSummary } from "../api/races";
import { STAGE_STATE_NAMES } from "../format";

const COLORS: Record<StageSummary["state"], string> = {
  scheduled: "text-slate-600",
  live: "font-semibold text-red-700",
  provisional: "font-semibold text-amber-800",
  official: "font-semibold text-green-800",
};

/** The state in words. The color only supports it. */
export function StageState({ state }: { state: StageSummary["state"] }) {
  return <span className={COLORS[state]}>{STAGE_STATE_NAMES[state]}</span>;
}
