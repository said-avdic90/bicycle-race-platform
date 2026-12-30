import type { Classification } from "./classifications";

const COLORS: Record<Classification, string> = {
  general: "fill-accent",
  points: "fill-jersey-points",
  mountains: "fill-white",
  youth: "fill-white",
  team: "fill-jersey-team",
};

/** The jersey of a leader. Two are white, so the name of the classification stands next to it. */
export function Jersey({ classification }: { classification: Classification }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className={`size-7 shrink-0 stroke-header ${COLORS[classification]}`}
    >
      <path
        strokeLinejoin="round"
        d="M7 2 3 4 1 9l3 1 1-2v10h10V8l1 2 3-1-2-5-4-2c-1 2-5 2-6 0Z"
      />
      {classification === "mountains" && (
        <g stroke="none" className="fill-jersey-mountains">
          <circle cx="8" cy="8" r="1.3" />
          <circle cx="12" cy="8" r="1.3" />
          <circle cx="10" cy="11.5" r="1.3" />
          <circle cx="8" cy="15" r="1.3" />
          <circle cx="12" cy="15" r="1.3" />
        </g>
      )}
    </svg>
  );
}
