import { RACE_POINTS, STAGE_POINTS } from "./season/seasonPoints";

/** Under every ranking of the season. */
export function SeasonPointsRule() {
  return (
    <p className="mt-3 max-w-prose text-sm text-muted">
      Season points: {RACE_POINTS[0]} for winning a race and {STAGE_POINTS[0]} for winning a stage of
      a race with more stages, down to {RACE_POINTS.at(-1)} for the tenth. A team has the points of
      its riders.
    </p>
  );
}
