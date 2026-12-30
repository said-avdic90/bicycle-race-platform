import { expect, it } from "vitest";

import { ALL_FANS, createLeague, standingsOf, YOUR_LEAGUES, yourRow } from "./standings";

const [friends = createLeague("Missing", 0)] = YOUR_LEAGUES;

function summary(yourRoundPoints: number | null) {
  return standingsOf(friends, yourRoundPoints).map(({ place, name, points, change }) => [
    place,
    name,
    points,
    change,
  ]);
}

it("shows the table before the round without round points", () => {
  expect(summary(null).slice(0, 5)).toEqual([
    [1, "Maja Dahl", 203, 0],
    [2, "Peter Novak", 196, 0],
    [3, "Elena Rossi", 191, 0],
    [4, "You", 187, 0],
    [5, "Tom Becker", 184, 0],
  ]);
  expect(standingsOf(friends, null).every(({ roundPoints }) => roundPoints === null)).toBe(true);
});

it("adds the round and shows who moved", () => {
  // 203 + 6, 196 + 22, 191 + 12, 187 + 21, 184 + 27, 179 + 15, 168 + 32 and 155 + 18.
  expect(summary(21)).toEqual([
    [1, "Peter Novak", 218, 1],
    [2, "Tom Becker", 211, 3],
    [3, "Maja Dahl", 209, -2],
    [4, "You", 208, 0],
    [5, "Elena Rossi", 203, -2],
    [6, "Hugo Lang", 200, 1],
    [7, "Sofia Marin", 194, -1],
    [8, "Anna Kowalska", 173, 0],
  ]);
});

it("gives a better place among all fans for more points", () => {
  const places = [0, 10, 30, 60].map((points) => yourRow(ALL_FANS, points)?.place ?? 0);

  expect(places).toEqual(places.toSorted((first, second) => second - first));
  expect(new Set(places).size).toBe(4);
  // The first three are known, and you are not one of them.
  expect(Math.min(...places)).toBeGreaterThan(3);
});

it("has only you in a new league", () => {
  const league = createLeague("Office", 2);

  expect(league.inviteCode).toBe("RIDE-5302");
  expect(standingsOf(league, null).map(({ place, name }) => [place, name])).toEqual([[1, "You"]]);
});
