import type { StageType } from "./calendar";
import { type Team, TEAMS } from "./people";
import { RIDER_STATISTICS, type RiderStatistics, type StageFinish } from "./riderStatistics";
import { RACES, type SeasonRace, type TeamPlacing } from "./season";
import { runningTotals, sum } from "./seasonPoints";

export interface TeamRace {
  race: SeasonRace;
  points: number;
  stageWins: number;
  /** The first rider of the team. Nothing if all of them abandoned. */
  best: SeasonRace["result"][number] | null;
  /** In the team classification, which a one-day race does not have. */
  placing: TeamPlacing | null;
}

export interface TeamStatistics {
  team: Team;
  rank: number;
  points: number;
  pointsByRace: number[];
  /** The place among the teams after every race. */
  rankByRace: number[];
  /** From the one with the most points. */
  riders: RiderStatistics[];
  races: TeamRace[];
  racesWon: number;
  stageWins: number;
  podiums: number;
  topTensByType: Record<StageType, number>;
}

function racesOf(team: Team, pointsByRace: number[]): TeamRace[] {
  return RACES.map((race, index) => ({
    race,
    points: pointsByRace[index] ?? 0,
    stageWins: race.stages.filter(({ finishers }) => finishers[0]?.rider.team.id === team.id).length,
    best: race.result.find(({ rider }) => rider.team.id === team.id) ?? null,
    placing: race.teams.find((placing) => placing.team.id === team.id) ?? null,
  }));
}

function countTopTens(finishes: StageFinish[], type: StageType): number {
  return finishes.filter(({ stage, placing }) => stage.type === type && placing && placing.place <= 10)
    .length;
}

function statisticsOf(team: Team): Omit<TeamStatistics, "rank" | "rankByRace"> {
  const riders = RIDER_STATISTICS.filter(({ rider }) => rider.team.id === team.id);
  const finishes = riders.flatMap((one) => one.finishes);
  const pointsByRace = RACES.map((_, index) => sum(riders.map((one) => one.pointsByRace[index] ?? 0)));

  return {
    team,
    points: sum(pointsByRace),
    pointsByRace,
    riders,
    races: racesOf(team, pointsByRace),
    racesWon: sum(riders.map((one) => one.racesWon)),
    stageWins: sum(riders.map((one) => one.stageWins)),
    podiums: sum(riders.map((one) => one.podiums)),
    topTensByType: {
      flat: countTopTens(finishes, "flat"),
      hilly: countTopTens(finishes, "hilly"),
      mountain: countTopTens(finishes, "mountain"),
    },
  };
}

function rankTeams(): TeamStatistics[] {
  const teams = TEAMS.map(statisticsOf).map((one) => ({
    ...one,
    totals: runningTotals(one.pointsByRace),
  }));
  const rankAfter = (points: number, raceIndex: number) =>
    1 + teams.filter(({ totals }) => (totals[raceIndex] ?? 0) > points).length;

  return teams
    .map(({ totals, ...one }) => ({
      ...one,
      rank: rankAfter(one.points, RACES.length - 1),
      rankByRace: totals.map(rankAfter),
    }))
    .sort((a, b) => a.rank - b.rank);
}

/** All teams, from the best of the season to the last. */
export const TEAM_STATISTICS: TeamStatistics[] = rankTeams();
