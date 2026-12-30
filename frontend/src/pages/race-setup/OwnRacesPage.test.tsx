import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import type { OwnEdition, OwnStage } from "../../api/raceSetup";
import { OwnRacesPage } from "./OwnRacesPage";

function stage(number: number): OwnStage {
  return {
    id: 8 + number,
    number,
    date: `2026-06-1${1 + number}`,
    type: "hilly",
    distance_km: 160,
    state: "scheduled",
    waypoints: [],
  };
}

const DRAFT: OwnEdition = {
  id: 4,
  name: "Test Tour",
  type: "multi_stage",
  year: 2026,
  start_date: "2026-06-12",
  end_date: "2026-06-14",
  stage_count: 3,
  is_published: false,
  can_edit: true,
  stages: [stage(1), stage(2), stage(3)],
};

function render(editions: OwnEdition[]): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["own-editions"], editions);
  const page = renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <OwnRacesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // React separates neighbouring texts with empty comments.
  return page.replaceAll("<!-- -->", "");
}

it("leads from a draft to its setup", () => {
  const page = render([DRAFT]);

  expect(page).toContain('href="/setup/4"');
  expect(page).toContain("3 stages");
  // One drawing for each stage.
  expect(page.match(/viewBox="0 0 100 100"/g)).toHaveLength(3);
  expect(page).toContain("You have not published a race yet.");
});

it("shows a draft that has no stages yet", () => {
  const empty = { year: null, start_date: null, end_date: null, stage_count: 0, stages: [] };
  const page = render([{ ...DRAFT, ...empty }]);

  expect(page).toContain("No dates yet");
  expect(page).toContain("Multi-stage race · No stages yet");
});

it("RACE-5 says which published race can still change", () => {
  const published = { ...DRAFT, is_published: true };

  expect(render([published])).toContain("Can change until its first stage starts");
  expect(render([{ ...published, can_edit: false }])).toContain("Locked, because it has started");
});
