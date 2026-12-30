import type { LiveDetails } from "../../api/races";
import { countRiders, GROUP_NAMES } from "../../format";

/**
 * Who is in front, in one sentence. It has no gap, because the top 10 on the same page comes from
 * another answer, and two different gaps would look like a mistake.
 */
export function describeRoad(groups: LiveDetails["groups"]): string | null {
  const [first] = groups;

  if (!first) {
    return null;
  }
  if (groups.length === 1) {
    return "All riders are together";
  }
  const front = `${GROUP_NAMES[first.kind]} of ${countRiders(first.entries.length)}`;
  return first.kind === "peloton" ? `${front} in front` : `${front} ahead of the peloton`;
}
