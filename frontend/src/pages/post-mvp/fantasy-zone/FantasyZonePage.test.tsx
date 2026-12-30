import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import { FantasyZonePage } from "./FantasyZonePage";
import { FIRST_PREDICTION, RESULT } from "./game";
import { RoundResult } from "./RoundResult";

function render(element: ReactElement): string {
  // React separates neighbouring texts with empty comments.
  return renderToString(<MemoryRouter>{element}</MemoryRouter>).replaceAll("<!-- -->", "");
}

const page = render(<FantasyZonePage />);

it("says that the fans and points are made up", () => {
  expect(page).toContain("A sketch with made-up fans and points. Nothing is saved.");
});

it("starts with two places to fill, and without the result", () => {
  expect(page.match(/Add a rider/g)).toHaveLength(2);
  expect(page).toContain("Add 2 more riders.");
  expect(page).not.toContain("See how it ends");
  expect(page).not.toContain("How it ended");
});

it("has the leagues of the fan and global ones to join", () => {
  expect(page).toContain("Sunday Riders");
  expect(page).toContain("Global · 48,310 members");
  expect(page).toContain('aria-label="Join Sprint Club"');
  expect(page).toContain("Create your own league");
});

it("shows what the prediction earned for each of the first five", () => {
  const [, second = null] = RESULT;
  const [first = null, ...others] = FIRST_PREDICTION.places;
  const result = render(
    <RoundResult prediction={{ places: [first, second, ...others.slice(1)], doubleBib: 72 }} />,
  );

  // Callum Thorne was predicted first and finished third, William Hartnoll was exact and doubled.
  expect(result).toContain("You said 1st");
  expect(result).toContain("You said 2nd, counts double");
  expect(result.match(/Not in your top five/g)).toHaveLength(3);
  expect(result).toContain("+23");
});
