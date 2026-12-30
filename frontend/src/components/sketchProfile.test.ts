import { expect, it } from "vitest";

import type { WaypointSummary } from "../api/races";
import { sketchProfile } from "./sketchProfile";

const DISTANCE_KM = 200;

function climb(kilometre: number, category: number): WaypointSummary {
  return { id: kilometre, kind: "climb", category, kilometre };
}

function sprint(kilometre: number): WaypointSummary {
  return { id: kilometre, kind: "sprint", category: null, kilometre };
}

it("RACE-11 draws a harder climb higher", () => {
  const waypoints = [climb(40, 3), climb(100, 2), climb(160, 1)];
  const { labels, heightAt } = sketchProfile("mountain", DISTANCE_KM, waypoints);
  const [third, second, first] = labels.map((label) => label.height);

  expect(third).toBeLessThan(second ?? 0);
  expect(second).toBeLessThan(first ?? 0);
  // Kilometre 160 of 200 is 80% of the way.
  expect(heightAt(80)).toBe(first);
  expect(heightAt(70)).toBeLessThan(heightAt(80));
  expect(heightAt(90)).toBeLessThan(heightAt(80));
});

it("RACE-11 does not draw a sprint as a climb", () => {
  const withSprint = sketchProfile("flat", DISTANCE_KM, [sprint(100)]);
  const without = sketchProfile("flat", DISTANCE_KM, []);

  expect(withSprint.heightAt(50)).toBe(without.heightAt(50));
});

it("draws from the start to the finish, inside the drawing", () => {
  const { path } = sketchProfile("mountain", DISTANCE_KM, [climb(199, 1), climb(1, 1)]);
  const points = [...path.matchAll(/L([\d.-]+) ([\d.-]+)/g)].map(([, left, top]) => [
    Number(left),
    Number(top),
  ]);

  expect(points.at(0)?.[0]).toBe(0);
  expect(points.at(-1)?.[0]).toBe(100);
  for (const [left = -1, top = -1] of points) {
    expect(left).toBeGreaterThanOrEqual(0);
    expect(left).toBeLessThanOrEqual(100);
    expect(top).toBeGreaterThan(0);
    expect(top).toBeLessThanOrEqual(100);
  }
});

it("keeps the labels of close sprints and climbs apart", () => {
  const { labels } = sketchProfile("flat", DISTANCE_KM, [sprint(100), sprint(104), sprint(108)]);
  const heights = labels.map((label) => label.height).sort((a, b) => a - b);

  // A label is 14% high. The sum of decimals can be a hair less.
  expect((heights[1] ?? 0) - (heights[0] ?? 0)).toBeGreaterThan(13.9);
  expect((heights[2] ?? 0) - (heights[1] ?? 0)).toBeGreaterThan(13.9);
});
