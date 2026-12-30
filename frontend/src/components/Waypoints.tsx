import type { ReactNode } from "react";

import type { StageDetails, WaypointDetails, WaypointSummary } from "../api/races";
import { formatProgress, formatWaypoint } from "../format";
import { Icon } from "./Icon";
import { kilometreNow } from "./kilometreNow";
import { EmptyMessage } from "./Messages";
import { Place } from "./Place";
import { QuietLink, RiderLink } from "./ProfileLinks";
import { useSecondsSince } from "./useSecondsSince";

interface WaypointPlanProps {
  stage: StageDetails;
  /** When the stage arrived, in milliseconds. */
  updatedAt: number;
}

/** What lies on the way, until the reader may see who was first there. */
export function WaypointPlan({ stage, updatedAt }: WaypointPlanProps) {
  const { waypoints, live, distance_km: distanceKm } = stage;
  const seconds = useSecondsSince(updatedAt);
  const kilometre = live && kilometreNow(live.progress, distanceKm, seconds);
  const next =
    kilometre === null ? undefined : waypoints.find((waypoint) => waypoint.kilometre > kilometre);

  return (
    <WaypointSection isEmpty={waypoints.length === 0}>
      <ol className="grid grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] gap-3">
        {waypoints.map((waypoint) => (
          <li
            key={waypoint.id}
            className={`card p-3 ${waypoint === next ? "border-primary bg-primary-soft" : ""}`}
          >
            <WaypointTitle waypoint={waypoint}>
              {kilometre !== null && ` · ${describeDistance(waypoint, kilometre)}`}
            </WaypointTitle>
          </li>
        ))}
      </ol>
    </WaypointSection>
  );
}

/** Seen from the first rider. */
function describeDistance(waypoint: WaypointSummary, kilometre: number): string {
  return waypoint.kilometre > kilometre
    ? `in ${formatProgress(kilometre, waypoint.kilometre).left} km`
    : "passed";
}

interface WaypointResultsProps {
  stage: StageDetails;
  waypoints: WaypointDetails[];
  /** What a commissaire can do with the order. */
  correction?: (waypoint: WaypointDetails) => ReactNode;
}

/** Who was first at each sprint and climb. */
export function WaypointResults({ stage, waypoints, correction }: WaypointResultsProps) {
  // A one-day race has no classifications, so its sprints and climbs give no points.
  const givesPoints = stage.edition_type === "multi_stage";

  return (
    <WaypointSection isEmpty={waypoints.length === 0}>
      <ol className="card-rows">
        {waypoints.map((waypoint) => (
          <li
            key={waypoint.id}
            className="grid gap-x-8 gap-y-4 border-b border-line p-4 last:border-0 lg:grid-cols-[14rem_1fr]"
          >
            <WaypointTitle waypoint={waypoint} />
            <div>
              <ol className="grid gap-x-8 gap-y-2 sm:grid-cols-2 xl:grid-cols-3">
                {waypoint.places.map((place) => (
                  <li key={place.entry.id} className="flex items-center gap-3">
                    <Place position={place.position} />
                    <p className="flex grow items-baseline justify-between gap-x-3 leading-tight sm:block">
                      <span className={place.position === 1 ? "font-semibold" : ""}>
                        <QuietLink>
                          <RiderLink id={place.entry.rider_id} name={place.entry.rider_name} />
                        </QuietLink>
                      </span>
                      {givesPoints && (
                        <span className="text-sm whitespace-nowrap text-muted tabular-nums sm:block">
                          {place.points === 1 ? "1 point" : `${place.points} points`}
                        </span>
                      )}
                    </p>
                  </li>
                ))}
              </ol>
              {correction?.(waypoint)}
            </div>
          </li>
        ))}
      </ol>
    </WaypointSection>
  );
}

function WaypointSection({ isEmpty, children }: { isEmpty: boolean; children: ReactNode }) {
  return (
    <section aria-label="Sprints and climbs">
      <h2 className="mt-8 mb-3 text-xl font-semibold">Sprints and climbs</h2>
      {isEmpty ? <EmptyMessage>This stage has no sprints or climbs.</EmptyMessage> : children}
    </section>
  );
}

interface WaypointTitleProps {
  waypoint: WaypointSummary;
  /** Follows the kilometre. */
  children?: ReactNode;
}

/** A sprint has the color of the points jersey, a climb that of the mountains jersey. */
function WaypointTitle({ waypoint, children }: WaypointTitleProps) {
  const color = waypoint.kind === "sprint" ? "bg-jersey-points" : "bg-jersey-mountains";

  return (
    <div className="flex items-center gap-3 self-start">
      <span className={`flex size-10 items-center justify-center rounded-lg text-white ${color}`}>
        <Icon name={waypoint.kind} />
      </span>
      <div>
        <h3 className="font-semibold">{formatWaypoint(waypoint)}</h3>
        <p className="text-sm text-muted tabular-nums">
          Km {waypoint.kilometre}
          {children}
        </p>
      </div>
    </div>
  );
}
