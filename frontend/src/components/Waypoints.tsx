import type { ReactNode } from "react";

import type { StageDetails, WaypointDetails } from "../api/races";
import { formatWaypoint } from "../format";
import { EmptyMessage } from "./Messages";
import { RiderLink } from "./ProfileLinks";

interface WaypointsProps {
  stage: StageDetails;
  /** With the places, if the reader may see them. */
  waypoints: WaypointDetails[];
  /** What a commissaire can do with the order. */
  correction?: (waypoint: WaypointDetails) => ReactNode;
}

export function Waypoints(props: WaypointsProps) {
  return (
    <section aria-label="Sprints and climbs">
      <h2 className="mt-8 mb-3 text-xl font-semibold">Sprints and climbs</h2>
      {props.waypoints.length === 0 ? (
        <EmptyMessage>This stage has no sprints or climbs.</EmptyMessage>
      ) : (
        <WaypointList {...props} />
      )}
    </section>
  );
}

function WaypointList({ stage, waypoints, correction }: WaypointsProps) {
  // A one-day race has no classifications, so its sprints and climbs give no points.
  const givesPoints = stage.edition_type === "multi_stage";

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {waypoints.map((waypoint) => (
        <li key={waypoint.id} className="rounded-lg border border-slate-200 bg-white p-4">
          <h3 className="font-semibold">{formatWaypoint(waypoint)}</h3>
          <p className="text-sm text-slate-600">
            {waypoint.kilometre} km of {stage.distance_km} km
          </p>
          <ol className="mt-2 grid gap-1">
            {waypoint.places.map((place) => (
              <li key={place.entry.id} className="flex justify-between gap-3">
                <span>
                  {place.position}.{" "}
                  <RiderLink id={place.entry.rider_id} name={place.entry.rider_name} />
                </span>
                {givesPoints && (
                  <span className="whitespace-nowrap text-slate-600">
                    {place.points === 1 ? "1 point" : `${place.points} points`}
                  </span>
                )}
              </li>
            ))}
          </ol>
          {correction?.(waypoint)}
        </li>
      ))}
    </ul>
  );
}
