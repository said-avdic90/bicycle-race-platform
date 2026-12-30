import type { RiderDetails } from "../api/profiles";
import { describeNoResult, formatExit } from "../format";

type RiderRace = RiderDetails["races"][number];

/** What the place of a rider in a race is in, or why there is none. */
export function describeRiderRace({
  edition,
  place,
  after_stage: afterStage,
  stages,
}: RiderRace): string {
  const lastStage = stages.at(-1);

  if (place !== null) {
    return edition.type === "one_day"
      ? "One-day race"
      : `General classification after stage ${afterStage}`;
  }
  if (!lastStage) {
    return describeNoResult(edition);
  }
  if (lastStage.status === "FINISHED") {
    return "No place in the general classification";
  }
  return formatExit(edition.type, lastStage.status, lastStage.stage_number);
}
