import type { Rider } from "./people";
import type { SeasonRace } from "./season";

/** The first ten of a race, and the first ten of every stage of a race with more stages. */
export const RACE_POINTS = [100, 80, 65, 55, 45, 36, 28, 20, 12, 6];
export const STAGE_POINTS = [20, 17, 15, 13, 11, 10, 9, 8, 7, 6];

export function pointsForRace(place: number): number {
  return RACE_POINTS[place - 1] ?? 0;
}

export function pointsForStage(race: SeasonRace, place: number): number {
  return race.type === "multi_stage" ? (STAGE_POINTS[place - 1] ?? 0) : 0;
}

/** What a rider brought from one race, for its result and for its stages. */
export function pointsOf(rider: Rider, race: SeasonRace): number {
  const inRace = race.result.find((placing) => placing.rider === rider);
  const onStages = race.stages.map((stage) => {
    const onStage = stage.finishers.find((placing) => placing.rider === rider);
    return onStage ? pointsForStage(race, onStage.place) : 0;
  });
  return sum([inRace ? pointsForRace(inRace.place) : 0, ...onStages]);
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function average(values: number[]): number | null {
  return values.length === 0 ? null : sum(values) / values.length;
}

/** The total after every race: 3, 0, 5 is 3, 3, 8. */
export function runningTotals(values: number[]): number[] {
  return values.map((_, index) => sum(values.slice(0, index + 1)));
}
