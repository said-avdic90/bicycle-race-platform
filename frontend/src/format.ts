import type { StageSummary } from "./api/home";
import type { Role } from "./api/session";

export const ROLE_NAMES: Record<Role, string> = {
  fan: "Fan",
  media: "Media",
  rider: "Rider",
  team_staff: "Team staff",
  organiser: "Organiser",
  commissaire: "Commissaire",
};

const STAGE_TYPE_NAMES: Record<StageSummary["type"], string> = {
  flat: "Flat",
  hilly: "Hilly",
  mountain: "Mountain",
};

// The API sends plain dates. Reading them as UTC keeps the day the same in every time zone.
const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(date: string): string {
  return dateFormat.format(new Date(date));
}

export function formatDateRange(start: string, end: string): string {
  return dateFormat.formatRange(new Date(start), new Date(end));
}

export function formatStage(stage: StageSummary): string {
  return `${STAGE_TYPE_NAMES[stage.type]}, ${stage.distance_km} km`;
}
