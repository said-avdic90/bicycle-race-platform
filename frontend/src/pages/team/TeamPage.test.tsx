import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";

import type { TeamDetails } from "../../api/profiles";
import { TeamPage } from "./TeamPage";

const RACE: TeamDetails["races"][number] = {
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
  after_stage: 2,
  place: 4,
  best_rider: {
    id: 7,
    bib_number: 21,
    rider_id: 3,
    rider_name: "Best Rider",
    team_id: 2,
    team_name: "Test Team",
  },
  best_rider_place: 11,
};
const TEAM: TeamDetails = {
  id: 2,
  name: "Test Team",
  country: { name: "Sweden", flag: "/flags/se.svg" },
  riders: [
    {
      id: 5,
      name: "Fast Rider",
      type: "sprinter",
      country: { name: "Spain", flag: "/flags/es.svg" },
    },
  ],
  stage_wins: 1,
  best_stage_place: 1,
  races: [RACE],
};

function render(changes: Partial<TeamDetails> = {}): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["team", "2"], { ...TEAM, ...changes });
  const page = renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/teams/2"]}>
        <Routes>
          <Route path="/teams/:teamId" element={<TeamPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // React separates neighbouring texts with empty comments.
  return page.replaceAll("<!-- -->", "");
}

it("shows the riders and the place in every race", () => {
  const page = render();

  expect(page).toContain("Team · 1 rider<");
  expect(page).toContain("Fast Rider");
  expect(page).toContain("Sprinter");
  expect(page).toContain("Team classification after stage 2");
  expect(page).toContain("4th");
  expect(page).toContain("Best Rider</a></span> · 11th");
});

it("shows a logo and the flags of the team and of each rider (DEMO-7)", () => {
  const page = render();

  expect(page).toContain('src="/placeholders/team.svg"');
  expect(page).toContain('src="/flags/se.svg"');
  expect(page).toContain("Sweden</p>");
  expect(page).toContain('src="/flags/es.svg" alt="Spain"');
});

it("explains why a team has no place (CLS-8)", () => {
  const page = render({ races: [{ ...RACE, place: null }] });

  expect(page).toContain("No place in the team classification");
  expect(page).not.toContain("4th");
});

it("has no team classification in a one-day race (CLS-4)", () => {
  const edition = { ...RACE.edition, type: "one_day" as const, stage_count: 1 };
  const page = render({ races: [{ ...RACE, edition, place: null }] });

  expect(page).toContain("Best Rider</a></span> · 11th");
  expect(page).not.toContain("team classification");
});

it("explains an empty team", () => {
  const page = render({ riders: [], races: [] });

  expect(page).toContain("This team has no riders.");
  expect(page).toContain("This team is not in any race yet.");
});
