import { formatPlace } from "../../../format";

const countFormat = new Intl.NumberFormat("en-GB");

/** 48310 is 48,310. */
export function formatCount(count: number): string {
  return countFormat.format(count);
}

/** 4411 is 4,411th. */
export function formatOrdinal(place: number): string {
  return formatPlace(place).replace(String(place), formatCount(place));
}
