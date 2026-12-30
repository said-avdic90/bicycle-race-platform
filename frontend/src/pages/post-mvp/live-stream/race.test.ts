import { expect, it } from "vitest";

import { COURSE_PATH, DISTANCE_KM, pointAt, rightAt, UNITS_PER_KM } from "./course";
import { groupsAt, RIDERS, SPEED_UP } from "./race";

it("has every rider in exactly one group", () => {
  const bibs = groupsAt(0).flatMap((group) => group.riders.map((rider) => rider.bib));

  expect(RIDERS).toHaveLength(64);
  expect(new Set(bibs).size).toBe(64);
  expect(bibs).toHaveLength(64);
});

it("moves every group forward, in the same order", () => {
  for (let seconds = 0; seconds < 300; seconds += 10) {
    const now = groupsAt(seconds).map((group) => group.kilometre);
    const later = groupsAt(seconds + 1).map((group) => group.kilometre);

    expect(now).toEqual([...now].sort((a, b) => b - a));
    now.forEach((kilometre, index) => expect(later[index]).toBeGreaterThan(kilometre));
  }
});

it("shows the speed at which a group really moves", () => {
  const [before, after] = [groupsAt(100), groupsAt(100.1)];

  before.forEach((group, index) => {
    const ridden = (after[index]?.kilometre ?? 0) - group.kilometre;
    expect((ridden / (0.1 * SPEED_UP)) * 3600).toBeCloseTo(group.speedKmh, 0);
  });
});

it("starts again after the finish", () => {
  const leader = (seconds: number) => groupsAt(seconds)[0]?.kilometre ?? 0;

  expect(leader(300)).toBeGreaterThan(DISTANCE_KM - 5);
  expect(leader(300)).toBeLessThan(DISTANCE_KM);
  expect(leader(320)).toBeLessThan(leader(100));
});

it("measures the course from the start to the finish", () => {
  const [start, finish] = [pointAt(0), pointAt(DISTANCE_KM)];
  const [here, next] = [pointAt(50), pointAt(50.1)];

  expect(COURSE_PATH.startsWith(`M${start.x.toFixed(2)} ${start.y.toFixed(2)}L`)).toBe(true);
  expect(COURSE_PATH.endsWith(`L${finish.x.toFixed(2)} ${finish.y.toFixed(2)}`)).toBe(true);
  expect(Math.hypot(next.x - here.x, next.y - here.y)).toBeCloseTo(0.1 * UNITS_PER_KM, 1);
  expect(pointAt(DISTANCE_KM + 10)).toEqual(finish);
});

it("knows what is to the right of a rider", () => {
  const [here, ahead, right] = [pointAt(50), pointAt(50.01), rightAt(50)];
  const forward = { x: ahead.x - here.x, y: ahead.y - here.y };

  // On the screen y grows downwards: for a rider to the east, the right is below.
  expect(forward.x * right.y - forward.y * right.x).toBeGreaterThan(0);
  expect(Math.hypot(right.x, right.y)).toBeCloseTo(1);
});
