import { renderToString } from "react-dom/server";
import { MemoryRouter, Outlet, Route, Routes } from "react-router";
import { expect, it } from "vitest";

import type { EditionDetails } from "../../api/races";
import { StartListView } from "./StartListView";

type Row = EditionDetails["start_list"][number];

function row(bib: number, team: string, changes: Partial<Row> = {}): Row {
  return {
    entry: {
      id: bib,
      bib_number: bib,
      rider_id: 100 + bib,
      rider_name: `Rider Number${bib}`,
      team_id: Math.ceil(bib / 10),
      team_name: team,
    },
    left_on_stage: null,
    left_with_status: null,
    ...changes,
  };
}

const ABANDONED: Partial<Row> = { left_on_stage: 3, left_with_status: "DNF" };

function render(startList: Row[], type: EditionDetails["type"] = "multi_stage"): string {
  // The race that the page around the list has loaded.
  const edition = { type, start_list: startList };
  const page = renderToString(
    <MemoryRouter>
      <Routes>
        <Route element={<Outlet context={edition} />}>
          <Route path="*" element={<StartListView />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  // React separates neighbouring texts with empty comments.
  return page.replaceAll("<!-- -->", "");
}

it("shows every team with its riders and their bib numbers", () => {
  const page = render([row(1, "First Team"), row(2, "First Team"), row(11, "Second Team")]);

  expect(page).toContain('href="/teams/1"');
  expect(page).toContain('href="/teams/2"');
  expect(page).toContain("2 riders");
  expect(page).toContain("1 rider<");
  expect(page).toContain('href="/riders/111"');
  expect(page).toContain(">11<");
  expect(page).not.toContain("Left the race");
});

it("counts and marks the riders who left the race", () => {
  const page = render([row(1, "First Team"), row(2, "First Team", ABANDONED)]);

  expect(page).toContain("Left the race");
  expect(page).toContain("2 riders · 1 out");
  expect(page).toContain("Did not finish, stage 3");
});

it("does not mention a stage in a one-day race", () => {
  const page = render([row(1, "First Team", { ...ABANDONED, left_on_stage: 1 })], "one_day");

  expect(page).toContain("Did not finish");
  expect(page).not.toContain("stage 1");
});

it("says when nobody is on the list yet", () => {
  expect(render([])).toContain("The start list is not known yet.");
});
