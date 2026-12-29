import type { RaceProgress as Progress, StageDetails } from "../api/races";
import { REFRESH_SECONDS } from "../api/refresh";
import { formatProgress } from "../format";
import { useSecondsSince } from "./useSecondsSince";

interface RaceProgressProps {
  progress: Progress;
  distanceKm: number;
  /** When the progress arrived, in milliseconds. */
  updatedAt: number;
  waypoints?: StageDetails["waypoints"];
}

export function RaceProgress({ progress, distanceKm, updatedAt, waypoints }: RaceProgressProps) {
  const seconds = useSecondsSince(updatedAt);
  // The race moves on between two answers. Without a new answer it stops, not to run away.
  const movingSeconds = Math.min(seconds, REFRESH_SECONDS);
  const kilometre = Math.min(
    progress.kilometre + movingSeconds * progress.kilometres_per_second,
    distanceKm,
  );
  const { ridden, left } = formatProgress(kilometre, distanceKm);

  return (
    <div>
      <p className="flex flex-wrap justify-between gap-x-4">
        <span className="font-semibold tabular-nums">
          {ridden} of {distanceKm} km
        </span>
        <span className="text-slate-600 tabular-nums">
          {kilometre < distanceKm ? `${left} km to go` : "The first riders have finished"}
        </span>
      </p>
      <div
        role="progressbar"
        aria-label="Kilometres ridden"
        aria-valuemin={0}
        aria-valuemax={distanceKm}
        aria-valuenow={Math.floor(kilometre)}
        className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200"
      >
        <div
          className="h-full rounded-full bg-blue-700 transition-[width] duration-1000 ease-linear"
          style={{ width: `${(kilometre / distanceKm) * 100}%` }}
        />
      </div>
      {waypoints && <WaypointMarks waypoints={waypoints} distanceKm={distanceKm} />}
      <p className="mt-1 text-sm text-slate-600 tabular-nums">Updated {seconds} s ago</p>
    </div>
  );
}

interface WaypointMarksProps {
  waypoints: StageDetails["waypoints"];
  distanceKm: number;
}

function WaypointMarks({ waypoints, distanceKm }: WaypointMarksProps) {
  return (
    <ul aria-label="Sprints and climbs on the way" className="relative h-6 text-xs text-slate-600">
      {waypoints.map((waypoint) => (
        <li
          key={waypoint.id}
          className="absolute -translate-x-1/2 border-t-4 border-slate-400 pt-0.5 whitespace-nowrap"
          style={{ left: `${(waypoint.kilometre / distanceKm) * 100}%` }}
        >
          {waypoint.kind === "sprint" ? "Sprint" : `Cat. ${waypoint.category}`}
        </li>
      ))}
    </ul>
  );
}
