import { describe, expect, it } from "vitest";

import { CALENDAR } from "./calendar";
import { RIDERS } from "./people";
import { duel, RIDER_STATISTICS, type RiderStatistics } from "./riderStatistics";
import { gapBands, orderAmong, RACE_STATISTICS, teamPointsIn } from "./raceStatistics";
import { earlierSeasonsOf, RACES } from "./season";
import { average, runningTotals, sum } from "./seasonPoints";
import { TEAM_STATISTICS } from "./teamStatistics";

function find(id: string): RiderStatistics {
  const statistics = RIDER_STATISTICS.find(({ rider }) => rider.id === id);
  if (!statistics) {
    throw new Error(`No rider ${id}`);
  }
  return statistics;
}

const ALL_STAGES = RACES.flatMap(({ stages }) => stages);

describe("the results", () => {
  it.each(RACES)("of $name fit together", ({ stages, starters, result }) => {
    let riding = starters;
    for (const { finishers, abandoned, waypoints, waypointOrders } of stages) {
      expect(new Set([...finishers.map(({ rider }) => rider), ...abandoned])).toEqual(new Set(riding));
      expect(finishers.map(({ gapSeconds }) => gapSeconds)).toEqual(
        finishers.map(({ gapSeconds }) => gapSeconds).toSorted((a, b) => a - b),
      );
      expect(waypointOrders).toHaveLength(waypoints.length);
      riding = finishers.map(({ rider }) => rider);
    }
    expect(new Set(result.map(({ rider }) => rider))).toEqual(new Set(riding));
  });

  it("have six riders of every team at every start", () => {
    for (const { starters } of RACES) {
      expect(new Set(starters).size).toBe(48);
      for (const { team } of TEAM_STATISTICS) {
        expect(starters.filter((rider) => rider.team.id === team.id)).toHaveLength(6);
      }
    }
  });

  it("have a stage for every course of the calendar", () => {
    expect(RACES.map(({ stages }) => stages.length)).toEqual(CALENDAR.map(({ stages }) => stages.length));
  });
});

describe("the three rankings agree", () => {
  it("on the points", () => {
    const ofRiders = sum(RIDER_STATISTICS.map(({ points }) => points));
    const ofRaces = sum(RACES.flatMap((race) => teamPointsIn(race).map(({ points }) => points)));

    expect(sum(TEAM_STATISTICS.map(({ points }) => points))).toBe(ofRiders);
    expect(ofRaces).toBe(ofRiders);
    // 10 races with 447 points, and 19 stages in races with more stages with 116.
    expect(ofRiders).toBe(10 * 447 + 19 * 116);
  });

  it("on the wins", () => {
    expect(sum(RIDER_STATISTICS.map(({ stageWins }) => stageWins))).toBe(ALL_STAGES.length);
    expect(sum(TEAM_STATISTICS.map(({ stageWins }) => stageWins))).toBe(ALL_STAGES.length);
    expect(sum(RIDER_STATISTICS.map(({ racesWon }) => racesWon))).toBe(RACES.length);
    expect(sum(TEAM_STATISTICS.map(({ racesWon }) => racesWon))).toBe(RACES.length);
  });
});

it("counts the points of a rider race by race", () => {
  // Stone Bridge Classic: first, 100 points. Tour of the Valleys: second, with 80, and the places
  // 13, 1, 7 and 13 on its stages, with 0, 20, 9 and 0.
  expect(find("henrik-solvang").pointsByRace.slice(0, 3)).toEqual([0, 100, 109]);
});

it("ranks the teams after every race without sharing a place", () => {
  RACES.forEach((_, index) => {
    const places = TEAM_STATISTICS.map(({ rankByRace }) => rankByRace[index] ?? 0);
    expect(places.toSorted((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
  expect(TEAM_STATISTICS.map(({ rankByRace }) => rankByRace.at(-1))).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
});

it("counts the same duel from both sides", () => {
  const [one, other] = [find("henrik-solvang"), find("carlos-medrano")];
  const there = duel(one, other);
  const back = duel(other, one);

  expect(there.together).toBe(back.together);
  expect(there.ahead + back.ahead).toBe(there.together);
});

it("keeps every skill between nobody and everybody beaten", () => {
  const skills = RIDER_STATISTICS.flatMap((one) => Object.values(one.skills)).filter(
    (skill) => skill !== null,
  );
  expect(Math.min(...skills)).toBeGreaterThanOrEqual(0);
  expect(Math.max(...skills)).toBeLessThanOrEqual(100);
});

it("puts every finisher in one band behind the winner", () => {
  const { rider } = find("henrik-solvang");
  const finishers = [0, 0, 1, 30, 31, 120, 301].map((gapSeconds, index) => ({
    rider,
    place: index + 1,
    gapSeconds,
  }));

  expect(gapBands(finishers).map(({ count }) => count)).toEqual([2, 2, 1, 1, 0, 1]);
});

it("orders the first ten of a race among themselves", () => {
  for (const { race } of RACE_STATISTICS.filter((one) => one.race.type === "multi_stage")) {
    const topTen = race.result.slice(0, 10).map(({ rider }) => rider);
    const orders = orderAmong(topTen, race.stages);

    expect(topTen.map((rider) => orders.get(rider)?.at(-1))).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  }
});

it("starts the career of a rider with the first professional season", () => {
  for (const rider of RIDERS) {
    const [first] = earlierSeasonsOf(rider);
    expect(first?.year ?? 2025).toBe(Math.max(rider.professionalSince, 2021));
  }
});

it("adds up and averages", () => {
  expect(runningTotals([3, 0, 5])).toEqual([3, 3, 8]);
  expect(average([1, 2, 6])).toBe(3);
  expect(average([])).toBeNull();
});
