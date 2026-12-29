import type { TeamDetails } from "../api/profiles";
import { RiderLink } from "./ProfileLinks";

type TeamRace = TeamDetails["races"][number];

/** What a team has achieved in one race. */
export function TeamResult({ race }: { race: TeamRace }) {
  if (race.after_stage === 0) {
    return <p>No official result yet</p>;
  }
  return (
    <>
      {race.edition.type === "multi_stage" && (
        <p>
          {race.place === null
            ? "No place in the team classification"
            : `Place ${race.place} in the team classification after stage ${race.after_stage}`}
        </p>
      )}
      {race.best_rider && (
        <p>
          Best rider: <RiderLink id={race.best_rider.rider_id} name={race.best_rider.rider_name} />,
          place {race.best_rider_place}
        </p>
      )}
    </>
  );
}
