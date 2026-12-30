import type { RiderType } from "../../../api/profiles";
import type { StageType } from "../season/calendar";

/** Where each kind of rider is at home. They share a color and a shape with that kind of stage. */
export const HOME_OF: Record<RiderType, StageType> = {
  sprinter: "flat",
  all_rounder: "hilly",
  climber: "mountain",
};

const MARKS: Record<StageType, { color: string; path: string }> = {
  flat: { color: "fill-chart-flat", path: "M8 2a6 6 0 1 0 0 12A6 6 0 0 0 8 2" },
  hilly: { color: "fill-chart-hilly", path: "M8 1l7 7-7 7-7-7z" },
  mountain: { color: "fill-chart-mountain", path: "M8 1.5 15 14H1z" },
};

/** The color and the shape of one kind of stage. The shape is enough on its own. */
export function KindMark({ type, size = "size-3.5" }: { type: StageType; size?: string }) {
  const { color, path } = MARKS[type];

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={`shrink-0 overflow-visible stroke-surface stroke-2 [paint-order:stroke] ${color} ${size}`}
    >
      <path d={path} />
    </svg>
  );
}
