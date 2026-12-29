import type { EntrySummary } from "../api/races";

/** Riders whose bib number starts with the text or whose name contains it. */
export function findRiders(riders: EntrySummary[], text: string): EntrySummary[] {
  const wanted = text.trim().toLowerCase();
  if (wanted === "") {
    return [];
  }
  return riders
    .filter(
      (rider) =>
        String(rider.bib_number).startsWith(wanted) ||
        rider.rider_name.toLowerCase().includes(wanted),
    )
    .sort((one, other) => one.bib_number - other.bib_number);
}
