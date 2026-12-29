import { expect, it } from "vitest";

import type { EntrySummary } from "../api/races";
import { findRiders } from "./findRiders";

function rider(bib_number: number, rider_name: string): EntrySummary {
  return { id: bib_number, bib_number, rider_id: 1, rider_name, team_id: 1, team_name: "Team" };
}

const RIDERS = [rider(21, "Ana Berg"), rider(2, "Leo Bergman"), rider(12, "Tom Reed")];

it.each([
  ["", []],
  ["  ", []],
  ["2", [2, 21]],
  ["21", [21]],
  ["berg", [2, 21]],
  [" REED ", [12]],
  ["nobody", []],
])('finds riders for "%s"', (text, bibNumbers) => {
  expect(findRiders(RIDERS, text).map((found) => found.bib_number)).toEqual(bibNumbers);
});
