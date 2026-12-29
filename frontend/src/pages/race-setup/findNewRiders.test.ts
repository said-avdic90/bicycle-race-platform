import { expect, it } from "vitest";

import type { EntrySummary } from "../../api/races";
import type { Team } from "../../api/raceSetup";
import { findNewRiders } from "./findNewRiders";

const TEAMS: Team[] = [
  {
    id: 1,
    name: "Aurora",
    riders: [
      { id: 11, name: "Ana Berg", type: "climber" },
      { id: 12, name: "Leo Bergman", type: "sprinter" },
    ],
  },
  { id: 2, name: "Bergen Cycling", riders: [{ id: 21, name: "Tom Reed", type: "climber" }] },
  { id: 3, name: "Nobody Yet", riders: [] },
];
const LEO: EntrySummary = {
  id: 7,
  bib_number: 1,
  rider_id: 12,
  rider_name: "Leo Bergman",
  team_id: 1,
  team_name: "Aurora",
};

function names(text: string, startList: EntrySummary[] = []) {
  const { teams, riders } = findNewRiders(TEAMS, startList, text);
  return [teams.map((team) => team.name), riders.map((rider) => rider.name)];
}

it("offers every team with riders before anything is typed", () => {
  expect(names("")).toEqual([["Aurora", "Bergen Cycling"], []]);
});

it("finds teams and riders by a part of the name", () => {
  expect(names(" BERG ")).toEqual([["Bergen Cycling"], ["Ana Berg", "Leo Bergman"]]);
  expect(names("nothing")).toEqual([[], []]);
});

it("leaves out those who are already on the start list", () => {
  expect(names("berg", [LEO])).toEqual([["Bergen Cycling"], ["Ana Berg"]]);
  expect(findNewRiders(TEAMS, [LEO], "aurora").teams).toEqual([
    { id: 1, name: "Aurora", ridersToAdd: 1 },
  ]);
  expect(names("", [LEO, { ...LEO, id: 8, rider_id: 11 }])).toEqual([["Bergen Cycling"], []]);
});
