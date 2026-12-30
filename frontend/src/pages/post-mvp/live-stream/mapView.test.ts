import { expect, it } from "vitest";

import { MAP_HEIGHT, MAP_WIDTH, pointAt } from "./course";
import { placeRiders, project, sideOf, viewAt } from "./mapView";
import { groupsAt } from "./race";

const MIDDLE = { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 };

it("shows the whole map without a zoom", () => {
  expect(viewAt(0, pointAt(120))).toEqual({ ...MIDDLE, scale: 1 });
});

it("has the chosen place in the middle of the close-up", () => {
  const place = pointAt(120);
  const { x, y } = project(viewAt(1, place), place);

  expect(x).toBeCloseTo(MIDDLE.x);
  expect(y).toBeCloseTo(MIDDLE.y);
});

it("never shows what is behind the edge of the map", () => {
  const corner = project(viewAt(1, { x: 0, y: 0 }), { x: 0, y: 0 });

  expect(corner.x).toBeCloseTo(0);
  expect(corner.y).toBeCloseTo(0);
});

it("knows the sides of a rider on the screen", () => {
  // From kilometre 170 the course goes west along the coast.
  expect(pointAt(171).x).toBeLessThan(pointAt(170).x);
  expect(sideOf(170, "ahead")).toBe("left");
  expect(sideOf(170, "leftHand")).toBe("below");
  expect(sideOf(170, "rightHand")).toBe("above");
});

it.each([0, 1])("has a dot of its own for every rider (zoom %i)", (zoom) => {
  const groups = groupsAt(0);
  const view = viewAt(zoom, pointAt(groups[0]?.kilometre ?? 0));
  const dots = groups.flatMap((group) => placeRiders(group, zoom, view));
  const places = new Set(dots.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`));

  expect(dots).toHaveLength(64);
  expect(places.size).toBe(64);
});
