import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";

import type { EditionDetails, EntrySummary, Standings } from "../../api/races";
import { RacePage } from "./RacePage";
import { RaceResults } from "./RaceResults";

type Stage = EditionDetails["stages"][number];

function rider(name: string): EntrySummary {
  return {
    id: 7,
    bib_number: 21,
    rider_id: 3,
    rider_name: name,
    team_id: 2,
    team_name: "Test Team",
  };
}

function stage(number: number, changes: Partial<Stage>): Stage {
  return {
    id: 10 + number,
    number,
    date: `2026-06-1${number}`,
    type: "flat",
    distance_km: 140,
    state: "scheduled",
    waypoints: [],
    winner: null,
    ...changes,
  };
}

const LIVE = stage(3, { state: "live" });
const TOUR: EditionDetails = {
  id: 1,
  race_id: 11,
  name: "Test Tour",
  year: 2026,
  type: "multi_stage",
  status: "active",
  start_date: "2026-06-11",
  end_date: "2026-06-14",
  stage_count: 4,
  next_stage: LIVE,
  stages: [
    stage(1, { state: "official", winner: rider("First Winner") }),
    stage(2, { state: "official", winner: rider("Second Winner") }),
    LIVE,
    stage(4, {}),
  ],
  start_list: [],
};

function standingsLedBy(riderName: string, afterStage: number): Standings {
  const entry = rider(riderName);
  return {
    after_stage: afterStage,
    general: [{ position: 1, entry, time_seconds: 14_400, gap_seconds: 0 }],
    points: [{ position: 1, entry: rider("Fast Sprinter"), points: 56 }],
    mountains: [],
    youth: [],
    team: [
      { position: 1, team_id: 2, team_name: "Best Team", time_seconds: 43_205, gap_seconds: 0 },
    ],
  };
}

function render(search = "", latest = standingsLedBy("Rider Now", 2)): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["edition", "1"], TOUR);
  queryClient.setQueryData(["standings", 1, null], latest);
  queryClient.setQueryData(["standings", 1, "1"], standingsLedBy("Rider Before", 1));
  const page = renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/races/1${search}`]}>
        <Routes>
          <Route path="/races/:editionId" element={<RacePage />}>
            <Route index element={<RaceResults />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // React separates neighbouring texts with empty comments.
  return page.replaceAll("<!-- -->", "");
}

/** The text of the links to stages or to classifications, without the tags. */
function linkTexts(page: string, address: string): string[] {
  const links = page.match(new RegExp(`<a[^>]*href="${address}[^>]*>.*?</a>`, "g")) ?? [];
  return links.map((link) => link.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
}

it("shows for every stage its winner, what happens now or when it starts", () => {
  const page = render();

  expect(linkTexts(page, "/stages/")).toEqual([
    "Stage 1 , official Flat, 140 km Won by First Winner",
    "Stage 2 , official Flat, 140 km Won by Second Winner",
    "Stage 3 Flat, 140 km Live now",
    "Stage 4 Flat, 140 km 14 Jun",
  ]);
});

it("marks the profiles of the stages as schematic (RACE-11)", () => {
  expect(render()).toContain("Schematic profiles");
});

it("shows the leader of every classification", () => {
  expect(linkTexts(render(), "/races/1\\?classification=")).toEqual([
    "General Rider Now 4:00:00",
    "Points Fast Sprinter 56 points",
    "Mountains Nobody yet",
    "Youth Nobody yet",
    "Team Best Team 12:00:05",
  ]);
});

it("opens the chosen classification", () => {
  const page = render("?classification=points");

  expect(page).toContain("Points classification after stage 2");
  expect(page).not.toContain("General classification after stage 2");
});

it("shows the standings after the chosen stage", () => {
  const page = render("?after=1");

  expect(page).toContain("General classification after stage 1");
  expect(page).toContain("Rider Before");
  expect(page).not.toContain("Rider Now");
});

it("shows the latest standings if the chosen stage was reopened", () => {
  const page = render("?after=3");

  expect(page).toContain("General classification after stage 2");
  expect(page).not.toContain("Loading standings");
});

it("shows the stages but no jerseys before the first official result", () => {
  const page = render("", standingsLedBy("Nobody", 0));

  expect(page).toContain("Standings appear after the first official result.");
  expect(linkTexts(page, "/stages/")).toHaveLength(4);
  expect(linkTexts(page, "/races/1\\?classification=")).toEqual([]);
});
