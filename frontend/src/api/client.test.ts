import { expect, it } from "vitest";

import { describeProblem } from "./client";

const invalid = (...loc: (string | number)[]) => [{ loc, msg: "Too large", type: "less_than" }];

it("shows the sentence that the API sends", () => {
  expect(describeProblem("This stage is not live.")).toBe("This stage is not live.");
});

it("names the value that the API does not accept", () => {
  const problem = "is not valid. Change it and try again.";
  expect(describeProblem(invalid("body", "time_seconds"))).toBe(`The time ${problem}`);
  expect(describeProblem(invalid("body", "waypoints", 0, "kilometre"))).toBe(
    `The kilometre ${problem}`,
  );
  expect(describeProblem([])).toBe("Something went wrong. Try again in a moment.");
});
