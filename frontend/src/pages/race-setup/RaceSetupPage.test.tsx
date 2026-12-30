import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";

import type { EntrySummary } from "../../api/races";
import type { OwnEditionDetails, Team } from "../../api/raceSetup";
import { RaceAndStages } from "./RaceAndStages";
import { RaceSetupPage } from "./RaceSetupPage";
import { ReviewAndPublish } from "./ReviewAndPublish";
import { StartListSetup } from "./StartListSetup";

const DRAFT: OwnEditionDetails = {
  id: 4,
  name: "Test Tour",
  type: "multi_stage",
  year: 2026,
  start_date: "2026-06-12",
  end_date: "2026-06-12",
  stage_count: 1,
  start_list: [],
  is_published: false,
  can_edit: true,
  stages: [
    {
      id: 9,
      number: 1,
      date: "2026-06-12",
      type: "hilly",
      distance_km: 160,
      state: "scheduled",
      waypoints: [{ id: 3, kind: "climb", category: 2, kilometre: 88.5 }],
    },
  ],
};

const ENTRY: EntrySummary = {
  id: 7,
  bib_number: 21,
  rider_id: 3,
  rider_name: "Test Rider",
  team_id: 2,
  team_name: "Test Team",
};
const TEAMS: Team[] = [
  {
    id: 2,
    name: "Test Team",
    riders: [
      { id: 3, name: "Test Rider", type: "climber" },
      { id: 4, name: "Other Rider", type: "climber" },
    ],
  },
];

function render(changes: Partial<OwnEditionDetails> = {}, part = ""): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["own-edition", "4"], { ...DRAFT, ...changes });
  queryClient.setQueryData(["teams"], TEAMS);
  const page = renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/setup/4${part}`]}>
        <Routes>
          <Route path="/setup/:editionId" element={<RaceSetupPage />}>
            <Route index element={<RaceAndStages />} />
            <Route path="start-list" element={<StartListSetup />} />
            <Route path="publish" element={<ReviewAndPublish />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // React separates neighbouring texts with empty comments.
  return page.replaceAll("<!-- -->", "");
}

it("lets the organiser change a draft and says that nobody else sees it", () => {
  const page = render();

  expect(page).toContain("Test Tour 2026");
  expect(page).toContain("Only you can see this race");
  expect(page).toContain("Stage 1: Hilly, 160 km");
  expect(page).toContain("Cat. 2 · km 88.5");
  expect(page).toContain('aria-label="Edit stage 1"');
  expect(page).toContain("Add stage");
});

it("shows a race that has started without a way to change it", () => {
  const page = render({ is_published: true, can_edit: false });

  expect(page).toContain("can no longer be changed");
  expect(page).not.toContain("numbered by date");
  expect(page).toContain("Stage 1: Hilly, 160 km");
  expect(page).not.toContain("<button");
});

it("does not offer a second stage in a one-day race", () => {
  expect(render({ type: "one_day" })).not.toContain("Add stage");
  expect(render({ type: "one_day", stages: [] })).toContain("Add stage");
});

it("has no year or dates before the first stage", () => {
  const page = render({ year: null, start_date: null, end_date: null, stages: [] });

  expect(page).toContain("Test Tour </h1>");
  expect(page).toContain("Add stage");
});

it("adds the missing riders of a team and removes those on the start list", () => {
  const page = render({ start_list: [ENTRY] }, "/start-list");

  expect(page).toContain("1 rider in 1 team");
  expect(page).toContain('aria-label="Remove Test Rider"');
  expect(page).toContain("Add </span>Test Team");
});

it("only shows the start list of a race that has started", () => {
  const started = { is_published: true, can_edit: false, start_list: [ENTRY] };
  const page = render(started, "/start-list");

  expect(page).toContain("Test Rider");
  expect(page).not.toContain("<button");
});

it("RACE-2 says what is still missing before the race can be published", () => {
  const empty = render({ stages: [], stage_count: 0, start_date: null, end_date: null });
  expect(empty).toContain("No stages yet");
  expect(empty).toContain("No riders yet");
  expect(empty).toContain("Needs a stage first");

  const ready = render({ start_list: [ENTRY] });
  expect(ready).toContain("1 stage<");
  expect(ready).toContain("1 rider<");
  expect(ready).toContain("Ready to publish");
});

it("RACE-1 has nothing more to publish in a published race", () => {
  expect(render({ is_published: true })).not.toContain('href="/setup/4/publish"');
});

it("shows what will be published", () => {
  expect(render({ start_list: [ENTRY] }, "/publish")).toContain("Publish race");
  expect(render({}, "/publish")).toContain("The start list is empty");
});

it("does not publish a race without stages", () => {
  const page = render({ stages: [], stage_count: 0, start_date: null }, "/publish");

  expect(page).toContain("Add at least one stage");
  expect(page).not.toContain("<button");
});
