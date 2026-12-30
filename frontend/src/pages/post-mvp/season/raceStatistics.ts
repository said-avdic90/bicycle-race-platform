import { type Rider, type Team, TEAMS } from "./people";
import { type Placing, RACES, type SeasonRace, type SeasonStage } from "./season";
import { pointsOf, sum } from "./seasonPoints";

export interface RaceStatistics {
  race: SeasonRace;
  winner: Placing;
  /** From the winner to the second. */
  marginSeconds: number;
  distanceKm: number;
  climbCount: number;
  averageSpeed: number;
  finishedShare: number;
  /** How many different riders led after a stage. */
  leaderCount: number;
}

function speedOf(distanceKm: number, seconds: number): number {
  return distanceKm / (seconds / 3600);
}

/** Of the winner, in kilometres per hour. */
export function stageSpeed(stage: SeasonStage): number {
  return speedOf(stage.distance_km, stage.winnerSeconds);
}

function statisticsOf(race: SeasonRace): RaceStatistics {
  const [winner, second] = race.result;
  if (!winner) {
    throw new Error(`Nobody finished ${race.name}.`);
  }
  const distanceKm = sum(race.stages.map((stage) => stage.distance_km));

  return {
    race,
    winner,
    marginSeconds: second?.gapSeconds ?? 0,
    distanceKm,
    climbCount: race.stages.flatMap(({ waypoints }) =>
      waypoints.filter(({ kind }) => kind === "climb"),
    ).length,
    averageSpeed: speedOf(distanceKm, sum(race.stages.map((stage) => stage.winnerSeconds))),
    finishedShare: race.result.length / race.starters.length,
    leaderCount: new Set(race.stages.map(({ general }) => general[0]?.rider)).size,
  };
}

/** All races in the order of the calendar. */
export const RACE_STATISTICS: RaceStatistics[] = RACES.map(statisticsOf);

/** Season points that every team took from the race, from the most to the least. */
export function teamPointsIn(race: SeasonRace): { team: Team; points: number }[] {
  return TEAMS.map((team) => ({
    team,
    points: sum(
      race.starters.filter((rider) => rider.team.id === team.id).map((rider) => pointsOf(rider, race)),
    ),
  })).sort((a, b) => b.points - a.points);
}

/** The place of a rider among the given ones after every stage. */
export function orderAmong(riders: Rider[], stages: SeasonStage[]): Map<Rider, number[]> {
  const orders = stages.map(({ general }) =>
    general.map(({ rider }) => rider).filter((rider) => riders.includes(rider)),
  );
  return new Map(riders.map((rider) => [rider, orders.map((order) => order.indexOf(rider) + 1)]));
}

export interface GapBand {
  name: string;
  count: number;
}

const BANDS: { name: string; upTo: number }[] = [
  { name: "With the winner", upTo: 0 },
  { name: "Up to 0:30", upTo: 30 },
  { name: "Up to 1:00", upTo: 60 },
  { name: "Up to 2:00", upTo: 120 },
  { name: "Up to 5:00", upTo: 300 },
  { name: "More than 5:00", upTo: Infinity },
];

/** How many riders finished in every band behind the winner. */
export function gapBands(finishers: Placing[]): GapBand[] {
  return BANDS.map(({ name, upTo }, index) => {
    const from = BANDS[index - 1]?.upTo ?? -1;
    const inBand = finishers.filter(({ gapSeconds }) => gapSeconds > from && gapSeconds <= upTo);
    return { name, count: inBand.length };
  });
}
