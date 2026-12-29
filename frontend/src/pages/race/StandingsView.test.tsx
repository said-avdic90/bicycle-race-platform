import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";

import type { EditionDetails, EntrySummary, Standings } from "../../api/races";
import { RacePage } from "./RacePage";
import { StandingsView } from "./StandingsView";

const TOUR: EditionDetails = {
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
  stages: [],
  start_list: [],
};

function standingsLedBy(riderName: string, afterStage: number): Standings {
  const entry: EntrySummary = {
    id: 7,
    bib_number: 21,
    rider_id: 3,
    rider_name: riderName,
    team_id: 2,
    team_name: "Test Team",
  };
  const general = [{ position: 1, entry, time_seconds: 14_400, gap_seconds: 0 }];
  return { after_stage: afterStage, general, points: [], mountains: [], youth: [], team: [] };
}

function render(search: string): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["edition", "1"], TOUR);
  queryClient.setQueryData(["standings", 1, null], standingsLedBy("Rider Now", 2));
  queryClient.setQueryData(["standings", 1, "1"], standingsLedBy("Rider Before", 1));
  return renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/races/1/standings${search}`]}>
        <Routes>
          <Route path="/races/:editionId" element={<RacePage />}>
            <Route path="standings" element={<StandingsView />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it("shows the standings after the chosen stage", () => {
  expect(render("?after=1")).toContain("General classification after stage 1");
});

it("shows the latest standings if the chosen stage was reopened", () => {
  const page = render("?after=3");

  expect(page).toContain("General classification after stage 2");
  expect(page).not.toContain("Loading standings");
});
