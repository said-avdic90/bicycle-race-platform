import type { ReactNode } from "react";
import { Link } from "react-router";

import type { RiderDetails } from "../api/profiles";
import { formatGap, formatPlace, RESULT_STATUS_NAMES } from "../format";

type RiderStage = RiderDetails["races"][number]["stages"][number];

interface StageTilesProps<Stage> {
  label: string;
  stages: Stage[];
  /** More about the stage, under the result. */
  children?: (stage: Stage) => ReactNode;
}

/** What one rider did on every stage. A stage win stands out. */
export function StageTiles<Stage extends RiderStage>(props: StageTilesProps<Stage>) {
  const { label, stages, children } = props;

  return (
    <ol
      aria-label={label}
      className="grid grid-cols-[repeat(auto-fit,minmax(8.4rem,1fr))] gap-2"
    >
      {stages.map((stage) => (
        <li key={stage.stage_id}>
          <Link
            to={`/stages/${stage.stage_id}`}
            className={`block h-full rounded-xl border p-3 text-sm transition-colors hover:border-control ${
              stage.position === 1 ? "border-accent bg-accent-soft" : "border-line bg-surface"
            }`}
          >
            <span className="block text-muted">Stage {stage.stage_number}</span>
            <StageResult stage={stage} />
            {children?.(stage)}
          </Link>
        </li>
      ))}
    </ol>
  );
}

function StageResult({ stage }: { stage: RiderStage }) {
  if (stage.position === null || stage.gap_seconds === null) {
    return (
      <span className="mt-1 block text-base font-semibold">
        {RESULT_STATUS_NAMES[stage.status]}
      </span>
    );
  }
  return (
    <>
      <span className="block text-xl font-semibold">{formatPlace(stage.position)}</span>
      <span className="block tabular-nums">
        <span className="text-muted">Gap</span> {formatGap(stage.gap_seconds)}
      </span>
    </>
  );
}
