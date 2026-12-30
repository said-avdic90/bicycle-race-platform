import type { TeamDetails } from "../api/profiles";
import { describeNoResult, formatPlace } from "../format";
import { RiderLink } from "./ProfileLinks";

type TeamRace = TeamDetails["races"][number];

/** What a team has achieved in one race, next to its place. */
export function TeamResult({ race }: { race: TeamRace }) {
  const { best_rider: bestRider, best_rider_place: bestPlace } = race;

  if (race.after_stage === 0) {
    return <p>{describeNoResult(race.edition)}</p>;
  }
  return (
    <>
      {race.edition.type === "multi_stage" && (
        <p>
          {race.place === null
            ? "No place in the team classification"
            : `Team classification after stage ${race.after_stage}`}
        </p>
      )}
      {bestRider && bestPlace && (
        <p>
          Best rider:{" "}
          <span className="font-medium">
            <RiderLink id={bestRider.rider_id} name={bestRider.rider_name} />
          </span>{" "}
          · {formatPlace(bestPlace)}
        </p>
      )}
    </>
  );
}
