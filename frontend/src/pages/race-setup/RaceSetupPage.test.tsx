import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";

import type { OwnEditionDetails } from "../../api/raceSetup";
import { RaceSetupPage } from "./RaceSetupPage";

const DRAFT: OwnEditionDetails = {
  id: 4,
  name: "Test Tour",
  type: "multi_stage",
  year: 2026,
  start_date: "2026-06-12",
  end_date: "2026-06-12",
  stage_count: 1,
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

function render(changes: Partial<OwnEditionDetails> = {}): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["own-edition", "4"], { ...DRAFT, ...changes });
  const page = renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/setup/4"]}>
        <Routes>
          <Route path="/setup/:editionId" element={<RaceSetupPage />} />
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
  expect(page).toContain("Climb, category 2");
  expect(page).toContain('aria-label="Edit stage 1"');
  expect(page).toContain("Add stage");
});

it("shows a race that has started without a way to change it", () => {
  const page = render({ is_published: true, can_edit: false });

  expect(page).toContain("can no longer be changed");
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
