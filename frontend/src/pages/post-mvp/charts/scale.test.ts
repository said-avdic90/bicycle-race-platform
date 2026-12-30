import { expect, it } from "vitest";

import { smoothPath, straightPath, ticksUpTo } from "./scale";

it.each([
  [390, [0, 100, 200, 300, 400]],
  [1170, [0, 500, 1000, 1500]],
  [7, [0, 2, 4, 6, 8]],
  [3, [0, 1, 2, 3]],
])("chooses round numbers up to %i", (highest, ticks) => {
  expect(ticksUpTo(highest)).toEqual(ticks);
});

it("draws a line through all points", () => {
  expect(straightPath([[0, 10], [50, 20], [100, 0]])).toBe("M0 10L50 20L100 0");
});

it("bends a line only between the points", () => {
  expect(smoothPath([[0, 10], [100, 30]])).toBe("M0 10C50 10 50 30 100 30");
});
