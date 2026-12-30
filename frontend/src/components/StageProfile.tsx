import type { StageSummary, WaypointSummary } from "../api/races";
import { sketchProfile } from "./sketchProfile";

interface StageProfileProps {
  stage: Pick<StageSummary, "type" | "distance_km">;
  waypoints: WaypointSummary[];
  /** Where the first rider is. */
  kilometre: number;
}

/** A sketch of the stage for a dark background, with the part that is already ridden. */
export function StageProfile({ stage, waypoints, kilometre }: StageProfileProps) {
  const { path, labels, heightAt } = sketchProfile(stage.type, stage.distance_km, waypoints);
  const ridden = (kilometre / stage.distance_km) * 100;
  const isOnTheWay = ridden > 0 && ridden < 100;

  return (
    <div className="relative h-36 text-xs sm:h-44">
      <Terrain path={path} color="fill-profile" />
      <div
        className="absolute inset-0 transition-[clip-path] duration-1000 ease-linear"
        style={{ clipPath: `inset(0 ${100 - ridden}% 0 0)` }}
      >
        <Terrain path={path} color="fill-accent" />
      </div>
      {isOnTheWay && (
        <div
          aria-hidden="true"
          className="absolute bottom-0 w-0.5 -translate-x-1/2 bg-white transition-[left,height] duration-1000 ease-linear before:absolute before:-top-1 before:-left-1 before:size-2.5 before:rounded-full before:bg-white"
          style={{ left: `${ridden}%`, height: `calc(${heightAt(ridden)}% + 0.75rem)` }}
        />
      )}
      <ul aria-label="Sprints and climbs on the way">
        {labels.map(({ waypoint, left, height }) => (
          <li
            key={waypoint.id}
            className="absolute -translate-x-1/2 pb-1 font-medium whitespace-nowrap"
            // A label near the start or the finish stays inside the drawing.
            style={{ left: `clamp(1.5rem, ${left}%, 100% - 1.5rem)`, bottom: `${height}%` }}
          >
            {waypoint.kind === "sprint" ? "Sprint" : `Cat. ${waypoint.category}`}
            <span className="sr-only"> at kilometre {waypoint.kilometre}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Terrain({ path, color }: { path: string; color: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={`absolute inset-0 size-full ${color}`}
    >
      <path d={path} />
    </svg>
  );
}
