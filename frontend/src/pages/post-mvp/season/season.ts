import { CALENDAR, type CalendarRace, type Course } from "./calendar";
import { type Rider, RIDERS, type Team, TEAMS } from "./people";
import results from "./results.json";

/** A place in a stage or in a classification. */
export interface Placing {
  rider: Rider;
  place: number;
  gapSeconds: number;
}

export interface RiderScore {
  rider: Rider;
  place: number;
  points: number;
}

export interface TeamPlacing {
  team: Team;
  place: number;
  gapSeconds: number;
}

export interface SeasonStage extends Course {
  number: number;
  winnerSeconds: number;
  finishers: Placing[];
  abandoned: Rider[];
  /** Riders from first to last, for every sprint and climb of the course. */
  waypointOrders: Rider[][];
  /** The general classification after this stage. Empty in a one-day race. */
  general: Placing[];
}

export interface SeasonRace extends Omit<CalendarRace, "stages"> {
  stages: SeasonStage[];
  starters: Rider[];
  /** The general classification, or the result of a one-day race. */
  result: Placing[];
  /** The time of the winner, in the general classification with the time bonuses. */
  seconds: number;
  points: RiderScore[];
  mountains: RiderScore[];
  youth: Placing[];
  teams: TeamPlacing[];
  earlierWinners: { year: number; rider: Rider; marginSeconds: number }[];
}

interface StageData {
  seconds: number;
  order: number[];
  gaps: number[];
  abandoned: number[];
  waypoints: number[][];
  general?: number[];
  generalGaps?: number[];
}

interface RaceData {
  starters: number[];
  stages: StageData[];
  /** Of the winner. Only for a race with more stages. */
  seconds?: number;
  points?: number[][];
  mountains?: number[][];
  youth?: number[][];
  team?: number[][];
}

/*
 * The season was ridden once by the simulator of the backend, and its classification engine
 * counted the standings. Only the outcome is kept here, with bib numbers in place of riders.
 */
const RACE_DATA = new Map<string, RaceData>(Object.entries(results.races));
const WINNERS = new Map<string, number[][]>(Object.entries(results.winners));
const EARLIER_SEASONS = new Map<string, number[][]>(Object.entries(results.earlierSeasons));

const RIDERS_BY_BIB = new Map(RIDERS.map((rider) => [rider.bib, rider]));

function riderWith(bib: number | undefined): Rider {
  const rider = RIDERS_BY_BIB.get(bib ?? 0);
  if (!rider) {
    throw new Error(`The season has no rider with the bib number ${bib}.`);
  }
  return rider;
}

function toPlacings(bibs: number[] = [], gaps: number[] = []): Placing[] {
  return bibs.map((bib, index) => ({
    rider: riderWith(bib),
    place: index + 1,
    gapSeconds: gaps[index] ?? 0,
  }));
}

function toScores(rows: number[][] = []): RiderScore[] {
  return rows.map(([bib, points = 0], index) => ({
    rider: riderWith(bib),
    place: index + 1,
    points,
  }));
}

function toTeamPlacings(rows: number[][] = []): TeamPlacing[] {
  return rows.flatMap(([teamIndex = 0, gapSeconds = 0], index) => {
    const team = TEAMS[teamIndex];
    return team ? [{ team, place: index + 1, gapSeconds }] : [];
  });
}

function toStage(course: Course, data: StageData, index: number): SeasonStage {
  return {
    ...course,
    number: index + 1,
    winnerSeconds: data.seconds,
    finishers: toPlacings(data.order, data.gaps),
    abandoned: data.abandoned.map(riderWith),
    waypointOrders: data.waypoints.map((bibs) => bibs.map(riderWith)),
    general: toPlacings(data.general, data.generalGaps),
  };
}

function toRace(race: CalendarRace): SeasonRace {
  const data = RACE_DATA.get(race.id);
  const stages = race.stages.flatMap((course, index) => {
    const stage = data?.stages[index];
    return stage ? [toStage(course, stage, index)] : [];
  });
  const last = stages.at(-1);
  if (!data || !last) {
    throw new Error(`The season has no results for ${race.name}.`);
  }

  return {
    ...race,
    stages,
    starters: data.starters.map(riderWith),
    result: race.type === "one_day" ? last.finishers : last.general,
    seconds: data.seconds ?? last.winnerSeconds,
    points: toScores(data.points),
    mountains: toScores(data.mountains),
    youth: toPlacings(
      data.youth?.map(([bib = 0]) => bib),
      data.youth?.map(([, gap = 0]) => gap),
    ),
    teams: toTeamPlacings(data.team),
    earlierWinners: (WINNERS.get(race.id) ?? []).map(([year = 0, bib, marginSeconds = 0]) => ({
      year,
      rider: riderWith(bib),
      marginSeconds,
    })),
  };
}

export const RACES: SeasonRace[] = CALENDAR.map(toRace);

export interface EarlierSeason {
  year: number;
  points: number;
  stageWins: number;
}

export function earlierSeasonsOf(rider: Rider): EarlierSeason[] {
  const rows = EARLIER_SEASONS.get(String(rider.bib)) ?? [];
  return rows.map(([year = 0, points = 0, stageWins = 0]) => ({ year, points, stageWins }));
}
