import type { RaceProgress, StageSummary, WaypointSummary } from "../api/races";
import { formatProgress } from "../format";
import { kilometreNow } from "./kilometreNow";
import { StageProfile } from "./StageProfile";
import { useSecondsSince } from "./useSecondsSince";

interface StageCourseProps {
  stage: Pick<StageSummary, "type" | "distance_km" | "state">;
  waypoints: WaypointSummary[];
  /** Empty unless the stage is live. */
  progress: RaceProgress | null | undefined;
  /** When the progress arrived, in milliseconds. */
  updatedAt: number;
  background: "dark" | "light";
}

/** The profile of a stage, up to the edge of its card, and how far the race has come. */
export function StageCourse(props: StageCourseProps) {
  const { stage, waypoints, progress, updatedAt, background } = props;
  const seconds = useSecondsSince(updatedAt);
  const { distance_km: distanceKm, state } = stage;
  const withoutProgress = state === "scheduled" ? 0 : distanceKm;
  const kilometre = progress ? kilometreNow(progress, distanceKm, seconds) : withoutProgress;
  const { ridden, left } = formatProgress(kilometre, distanceKm);
  const mutedText = background === "dark" ? "text-white/75" : "text-muted";

  return (
    <>
      {progress && (
        <p className="flex flex-wrap items-baseline justify-between gap-x-4 px-5 pt-4 tabular-nums sm:px-6">
          {kilometre < distanceKm ? (
            <span>
              <span className="text-3xl font-semibold">{left}</span>{" "}
              <span className={mutedText}>km to go</span>
            </span>
          ) : (
            <span className="text-xl font-semibold">The first riders have finished</span>
          )}
          <span className={mutedText}>
            {ridden} of {distanceKm} km
          </span>
        </p>
      )}
      <StageProfile
        stage={stage}
        waypoints={waypoints}
        kilometre={kilometre}
        background={background}
      />
      <p className={`flex justify-between gap-4 px-5 py-2 text-xs sm:px-6 ${mutedText}`}>
        <span>Schematic profile</span>
        {progress && <span className="tabular-nums">Updated {seconds} s ago</span>}
      </p>
    </>
  );
}
