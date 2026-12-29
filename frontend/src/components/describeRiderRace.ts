import type { RiderDetails } from "../api/profiles";
import { RESULT_STATUS_NAMES } from "../format";

type RiderRace = RiderDetails["races"][number];

/** What a rider has achieved in one race, in a few words. */
export function describeRiderRace({
  edition,
  place,
  after_stage: afterStage,
  stages,
}: RiderRace): string {
  const lastStage = stages.at(-1);

  if (place !== null) {
    return edition.type === "one_day"
      ? `Place ${place}`
      : `Place ${place} in the general classification after stage ${afterStage}`;
  }
  if (!lastStage) {
    return "No official result yet";
  }
  if (lastStage.status === "FINISHED") {
    return "No place in the general classification";
  }
  return edition.type === "one_day"
    ? RESULT_STATUS_NAMES[lastStage.status]
    : `${RESULT_STATUS_NAMES[lastStage.status]}, stage ${lastStage.stage_number}`;
}
