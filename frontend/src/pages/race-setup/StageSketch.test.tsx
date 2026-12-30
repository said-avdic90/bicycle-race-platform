import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";

import type { WaypointData } from "../../api/raceSetup";
import { StageSketch } from "./StageSketch";

const CLIMB: WaypointData = { kind: "climb", category: 1, kilometre: 80 };
const SPRINT: WaypointData = { kind: "sprint", category: null, kilometre: 30 };

function render(distanceKm: number, waypoints: WaypointData[]): string {
  return renderToString(
    <StageSketch type="mountain" distance_km={distanceKm} waypoints={waypoints} />,
  );
}

it("RACE-11 draws the stage from what is in the form and marks it as schematic", () => {
  const sketch = render(100, [SPRINT, CLIMB]);

  expect(sketch).toContain("Sprint");
  expect(sketch).toContain("Cat. 1");
  expect(sketch).toContain("Schematic profile");
});

it.each([0, 401])("draws nothing for a distance of %d km", (distanceKm) => {
  const sketch = render(distanceKm, [CLIMB]);

  expect(sketch).toContain("Enter the distance");
  expect(sketch).not.toContain("<svg");
});

it.each([0, 100, 150])("RACE-4 leaves out a climb at kilometre %d of 100", (kilometre) => {
  const sketch = render(100, [SPRINT, { ...CLIMB, kilometre }]);

  expect(sketch).toContain("Sprint");
  expect(sketch).not.toContain("Cat. 1");
});
