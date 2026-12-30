import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";

import type { RiderDetails } from "../../api/profiles";
import { RiderPage } from "./RiderPage";

const TEAM = { id: 2, name: "Test Team" };
const RACE: RiderDetails["races"][number] = {
  edition: {
    id: 1,
    race_id: 11,
    name: "Test Tour",
    year: 2026,
    type: "multi_stage",
    status: "active",
    start_date: "2026-06-12",
    end_date: "2026-06-14",
    stage_count: 3,
    next_stage: null,
  },
  team: TEAM,
  after_stage: 2,
  place: 12,
  stages: [
    { stage_id: 1, stage_number: 1, status: "FINISHED", position: 3, gap_seconds: 12 },
    { stage_id: 2, stage_number: 2, status: "FINISHED", position: 1, gap_seconds: 0 },
  ],
};
const RIDER: RiderDetails = {
  id: 3,
  name: "Test Rider",
  country: { name: "Belgium", flag: "/flags/be.svg" },
  birth_date: "1997-04-02",
  type: "all_rounder",
  team: TEAM,
  stage_wins: 1,
  best_stage_place: 1,
  races_finished: 0,
  races: [RACE],
};

function render(changes: Partial<RiderDetails> = {}): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["rider", "3"], { ...RIDER, ...changes });
  const page = renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/riders/3"]}>
        <Routes>
          <Route path="/riders/:riderId" element={<RiderPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // React separates neighbouring texts with empty comments.
  return page.replaceAll("<!-- -->", "");
}

it("shows who the rider is and what they did in a race", () => {
  const page = render();

  expect(page).toContain("All-rounder · Born 2 April 1997");
  expect(page).toContain("Test Team");
  expect(page).toContain("General classification after stage 2");
  expect(page).toContain("12th");
  expect(page).toContain("+0:12");
});

it("shows a picture and the flag of the country (DEMO-7)", () => {
  const page = render();

  expect(page).toContain('src="/placeholders/rider.svg"');
  expect(page).toContain('src="/flags/be.svg"');
  expect(page).toContain("Belgium</p>");
});

it("marks only the stage that the rider won", () => {
  const [, first = "", second = ""] = render().split("<li>");

  expect(first).not.toContain("bg-accent-soft");
  expect(second).toContain("bg-accent-soft");
});

it("says how a rider left, and has no place for them", () => {
  const left = { stage_id: 2, stage_number: 2, position: null, gap_seconds: null };
  const stages = [...RACE.stages.slice(0, 1), { ...left, status: "DNF" as const }];
  const page = render({ races: [{ ...RACE, place: null, stages }] });

  expect(page).toContain("Did not finish, stage 2");
  expect(page).not.toContain("12th");
});

it("tells a race without a result from one that has not started", () => {
  const early = { ...RACE, after_stage: 0, place: null, stages: [] };
  expect(render({ races: [early] })).toContain("No official result yet");

  const upcoming = { ...early, edition: { ...RACE.edition, status: "upcoming" as const } };
  expect(render({ races: [upcoming] })).toContain("Not started yet");
});

it("names the old team only after a transfer (RACE-9)", () => {
  expect(render()).not.toContain("Rode for");
  expect(render({ team: { id: 9, name: "New Team" } })).toContain("Rode for Test Team");
});

it("shows a rider without a team, results or races", () => {
  const page = render({ team: null, best_stage_place: null, stage_wins: 0, races: [] });

  expect(page).toContain("Without a team");
  expect(page).toContain("–");
  expect(page).toContain("This rider is not in any race yet.");
});
