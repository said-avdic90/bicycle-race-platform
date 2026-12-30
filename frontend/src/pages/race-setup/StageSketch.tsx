import type { StageData } from "../../api/raceSetup";
import { StageProfile } from "../../components/StageProfile";
import { MAX_STAGE_KM } from "../../limits";

type StageSketchProps = Pick<StageData, "type" | "distance_km" | "waypoints">;

/** The profile of the stage in the form. It changes while the organiser is typing. */
export function StageSketch({ type, distance_km: distanceKm, waypoints }: StageSketchProps) {
  const isKnown = distanceKm > 0 && distanceKm <= MAX_STAGE_KM;
  // The rest has no place on the profile, because its kilometre is missing or wrong.
  const onTheWay = waypoints
    .map((waypoint, index) => ({ ...waypoint, id: index }))
    .filter(({ kilometre }) => kilometre > 0 && kilometre < distanceKm);

  return (
    <figure className="overflow-hidden rounded-lg border border-line bg-page">
      {isKnown ? (
        <StageProfile
          stage={{ type, distance_km: distanceKm }}
          waypoints={onTheWay}
          kilometre={0}
          background="light"
        />
      ) : (
        <p className="flex h-39 items-center justify-center p-4 text-center text-muted sm:h-47">
          Enter the distance to see the profile.
        </p>
      )}
      <figcaption className="px-3 py-1.5 text-xs text-muted">
        Schematic profile, drawn from the type and the climbs
      </figcaption>
    </figure>
  );
}
