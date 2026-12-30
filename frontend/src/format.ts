import type { RiderType } from "./api/profiles";
import type { LiveEventKind } from "./api/liveEvents";
import type {
  EditionSummary,
  GroupKind,
  ResultStatus,
  StageSummary,
  WaypointSummary,
} from "./api/races";
import type { Role } from "./api/session";

export const ROLE_NAMES: Record<Role, string> = {
  fan: "Fan",
  media: "Media",
  rider: "Rider",
  team_staff: "Team staff",
  organiser: "Organiser",
  commissaire: "Commissaire",
};

export const RIDER_TYPE_NAMES: Record<RiderType, string> = {
  sprinter: "Sprinter",
  climber: "Climber",
  all_rounder: "All-rounder",
};

export const STAGE_TYPE_NAMES: Record<StageSummary["type"], string> = {
  flat: "Flat",
  hilly: "Hilly",
  mountain: "Mountain",
};

export const RACE_TYPE_NAMES: Record<EditionSummary["type"], string> = {
  multi_stage: "Multi-stage",
  one_day: "One-day",
};

export const STAGE_STATE_NAMES: Record<StageSummary["state"], string> = {
  scheduled: "Not started yet",
  live: "Live now",
  provisional: "Unofficial result",
  official: "Official",
};

export const GROUP_NAMES: Record<GroupKind, string> = {
  breakaway: "Breakaway",
  chasers: "Chasers",
  peloton: "Peloton",
  dropped: "Dropped",
};

export const EVENT_NAMES: Record<LiveEventKind, string> = {
  attack: "Attack",
  crash: "Crash",
  abandon: "Abandon",
  note: "Note",
};

export const RESULT_STATUS_NAMES: Record<ResultStatus, string> = {
  FINISHED: "Finished",
  DNS: "Did not start",
  DNF: "Did not finish",
  OTL: "Outside the time limit",
  DSQ: "Disqualified",
};

/** How a rider left a race, for example "Did not finish, stage 3". */
export function formatExit(
  raceType: EditionSummary["type"],
  status: ResultStatus,
  stageNumber: number | null,
): string {
  const reason = RESULT_STATUS_NAMES[status];
  return raceType === "one_day" ? reason : `${reason}, stage ${stageNumber}`;
}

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

/** The next calendar day, in the form the API and date fields use. */
export function dayAfter(date: string): string {
  const day = new Date(date);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, "2026-01-01".length);
}

/** A moment in the time zone of the reader. */
export function formatDateTime(moment: string): string {
  return new Date(moment).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" });
}

export function formatDateRange(start: string, end: string): string {
  return dateFormat.formatRange(new Date(start), new Date(end));
}

const dayFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: "UTC" });
const shortMonthFormat = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });

export function formatDay(date: string): string {
  return dayFormat.format(new Date(date));
}

export function formatShortMonth(date: string): string {
  return shortMonthFormat.format(new Date(date));
}

/** 31 Dec, where the year is already known. */
export function formatShortDate(date: string): string {
  return `${formatDay(date)} ${formatShortMonth(date)}`;
}

const ordinalRules = new Intl.PluralRules("en-GB", { type: "ordinal" });
const ORDINAL_ENDINGS: Partial<Record<Intl.LDMLPluralRule, string>> = {
  one: "st",
  two: "nd",
  few: "rd",
};

/** 1st, 2nd, 3rd, 4th, 11th. */
export function formatPlace(place: number): string {
  return `${place}${ORDINAL_ENDINGS[ordinalRules.select(place)] ?? "th"}`;
}

export function countRiders(count: number): string {
  return count === 1 ? "1 rider" : `${count} riders`;
}

export function countTeams(count: number): string {
  return count === 1 ? "1 team" : `${count} teams`;
}

export function countPoints(count: number): string {
  return count === 1 ? "1 point" : `${count} points`;
}

export function countStages(count: number): string {
  return count === 1 ? "1 stage" : `${count} stages`;
}

export function formatStage(stage: Pick<StageSummary, "type" | "distance_km">): string {
  return `${STAGE_TYPE_NAMES[stage.type]}, ${stage.distance_km} km`;
}

/** Why a race has no place for anyone yet. */
export function describeNoResult({ status }: Pick<EditionSummary, "status">): string {
  return status === "upcoming" ? "Not started yet" : "No official result yet";
}

/** For example "Stage 5 of 6 · Mountain, 138.5 km". */
export function formatStageOf(edition: EditionSummary, stage: StageSummary): string {
  const name =
    edition.type === "one_day"
      ? "One-day race"
      : `Stage ${stage.number} of ${edition.stage_count}`;
  return `${name} · ${formatStage(stage)}`;
}

export function formatWaypoint(waypoint: WaypointSummary): string {
  return waypoint.kind === "sprint" ? "Sprint" : `Climb, category ${waypoint.category}`;
}

/** Where there is little room, for example on the profile of a stage. */
export function formatShortWaypoint(waypoint: Pick<WaypointSummary, "kind" | "category">): string {
  return waypoint.kind === "sprint" ? "Sprint" : `Cat. ${waypoint.category}`;
}

/** Kilometres ridden and left. Together they are always the whole distance. */
export function formatProgress(kilometre: number, distanceKm: number) {
  // Rounded down, so that nobody finishes early on the screen.
  const ridden = Math.floor(kilometre * 10) / 10;
  return { ridden: ridden.toFixed(1), left: (distanceKm - ridden).toFixed(1) };
}

/** 14405 seconds is 4:00:05. */
export function formatTime(seconds: number): string {
  const [hours, minutes] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60];
  return `${hours}:${twoDigits(minutes)}:${twoDigits(seconds % 60)}`;
}

/** What a form accepts as a time, for example 4:00:05. It is above zero and below a day. */
export const TIME_PATTERN = "(?!0?0:00:00)([01]?\\d|2[0-3]):[0-5]\\d:[0-5]\\d";

/** The seconds of a time that matches the pattern: the opposite of formatTime. */
export function parseTime(time: string): number {
  return time.split(":").reduce((seconds, part) => seconds * 60 + Number(part), 0);
}

/** The time behind the leader: +0:07 or +1:02:03. The leader has 0:00. */
export function formatGap(seconds: number): string {
  if (seconds === 0) {
    return "0:00";
  }
  return seconds < 3600
    ? `+${Math.floor(seconds / 60)}:${twoDigits(seconds % 60)}`
    : `+${formatTime(seconds)}`;
}

/** The first letters of the first and the last name. */
export function formatInitials(name: string): string {
  const parts = name.split(" ");
  return parts.length > 1 ? `${parts.at(0)?.at(0)}${parts.at(-1)?.at(0)}` : name.slice(0, 1);
}

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}
