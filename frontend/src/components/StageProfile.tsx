import type { StageSummary, WaypointSummary } from "../api/races";
import { formatShortWaypoint } from "../format";
import { sketchProfile } from "./sketchProfile";

type Background = "dark" | "light";

const COLORS: Record<Background, { ahead: string; ridden: string; marker: string }> = {
  dark: {
    ahead: "fill-profile",
    ridden: "fill-accent",
    marker: "bg-white before:bg-white before:ring-header",
  },
  light: {
    ahead: "fill-primary-line",
    ridden: "fill-primary",
    marker: "bg-ink before:bg-ink before:ring-surface",
  },
};

interface StageProfileProps {
  stage: Pick<StageSummary, "type" | "distance_km">;
  waypoints: WaypointSummary[];
  /** Where the first rider is. */
  kilometre: number;
  background: Background;
}

/** A sketch of the stage, with the part that is already ridden. */
export function StageProfile(props: StageProfileProps) {
  const { stage, waypoints, kilometre, background } = props;
  const colors = COLORS[background];
  const { path, labels, heightAt } = sketchProfile(stage.type, stage.distance_km, waypoints);
  const ridden = (kilometre / stage.distance_km) * 100;
  const isOnTheWay = ridden > 0 && ridden < 100;

  return (
    // The highest labels need the space above.
    <div className="relative mt-3 h-36 text-xs sm:h-44">
      <Terrain path={path} color={colors.ahead} />
      <div
        className="absolute inset-0 transition-[clip-path] duration-1000 ease-linear"
        style={{ clipPath: `inset(0 ${100 - ridden}% 0 0)` }}
      >
        <Terrain path={path} color={colors.ridden} />
      </div>
      {isOnTheWay && (
        <div
          aria-hidden="true"
          className={`absolute bottom-0 w-0.5 -translate-x-1/2 transition-[left,height] duration-1000 ease-linear before:absolute before:-top-1.25 before:-left-1 before:size-2.5 before:rounded-full before:ring-2 ${colors.marker}`}
          style={{ left: `${ridden}%`, height: `${heightAt(ridden)}%` }}
        />
      )}
      <ul aria-label="Sprints and climbs on the way">
        {labels.map(({ waypoint, left, height }) => (
          <li
            key={waypoint.id}
            className="absolute -translate-x-1/2 pb-2.5 font-medium whitespace-nowrap"
            // The dot of the race passes under a label. One near the start or the finish stays
            // inside the drawing.
            style={{ left: `clamp(1.5rem, ${left}%, 100% - 1.5rem)`, bottom: `${height}%` }}
          >
            {formatShortWaypoint(waypoint)}
            <span className="sr-only"> at kilometre {waypoint.kilometre}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface SmallStageProfileProps {
  stage: Pick<StageSummary, "type" | "distance_km">;
  waypoints: WaypointSummary[];
  color: string;
  height?: string;
}

/** Only the shape, for a small card. */
export function SmallStageProfile(props: SmallStageProfileProps) {
  const { stage, waypoints, color, height = "h-9" } = props;

  return (
    <div className={`relative ${height}`}>
      <Terrain
        path={sketchProfile(stage.type, stage.distance_km, waypoints).path}
        color={color}
      />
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
