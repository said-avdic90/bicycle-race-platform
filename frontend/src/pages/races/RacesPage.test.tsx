import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import type { ListedEdition } from "../../api/races";
import { RacesPage } from "./RacesPage";

type Stage = ListedEdition["stages"][number];

function stage(number: number, state: Stage["state"]): Stage {
  return {
    id: 10 + number,
    number,
    date: `2026-06-1${number}`,
    type: "flat",
    distance_km: 140,
    state,
    waypoints: [],
  };
}

function race(name: string, changes: Partial<ListedEdition>): ListedEdition {
  return {
    id: 1,
    race_id: 11,
    name,
    year: 2026,
    type: "one_day",
    status: "upcoming",
    start_date: "2026-06-11",
    end_date: "2026-06-11",
    stage_count: 1,
    next_stage: null,
    stages: [stage(1, "scheduled")],
    leader: null,
    ...changes,
  };
}

function leader(riderName: string, afterStage: number): ListedEdition["leader"] {
  return {
    entry: {
      id: 7,
      bib_number: 21,
      rider_id: 3,
      rider_name: riderName,
      team_id: 2,
      team_name: "Test Team",
    },
    after_stage: afterStage,
  };
}

const TOUR = race("Test Tour", {
  type: "multi_stage",
  status: "active",
  end_date: "2026-06-13",
  stage_count: 3,
  next_stage: stage(2, "live"),
  stages: [stage(1, "official"), stage(2, "live"), stage(3, "scheduled")],
  leader: leader("Rider Ahead", 1),
});

function render(
  editions: Partial<Record<"active" | "upcoming" | "finished", ListedEdition[]>>,
): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["editions"], { active: [], upcoming: [], finished: [], ...editions });
  const html = renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <RacesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // React separates neighbouring texts with empty comments.
  return html.replaceAll("<!-- -->", "");
}

it("shows who leads an active race, with a link to every stage", () => {
  const html = render({ active: [TOUR] });

  expect(html).toContain("Leads after stage 1");
  expect(html).toContain("Rider Ahead");
  expect(html).toContain("Follow live");
  for (const id of [11, 12, 13]) {
    expect(html).toContain(`href="/stages/${id}"`);
  }
  expect(html).toContain(", Official");
  expect(html).toContain(", Live now");
});

it("shows nobody in front before the first official result", () => {
  const html = render({ active: [{ ...TOUR, leader: null }] });

  expect(html).toContain("Test Tour");
  expect(html).not.toContain("Leads after");
});

it("shows who won a finished race", () => {
  const html = render({
    finished: [
      race("Test Classic", {
        status: "finished",
        stages: [stage(1, "official")],
        leader: leader("Rider First", 1),
      }),
    ],
  });

  expect(html).toContain("Won by");
  expect(html).toContain("Rider First");
  expect(html).toContain("One-day race · Flat, 140 km");
});

it("says how many stages an upcoming tour has", () => {
  const html = render({
    upcoming: [
      race("Next Tour", {
        type: "multi_stage",
        stage_count: 2,
        stages: [stage(1, "scheduled"), stage(2, "scheduled")],
      }),
    ],
  });

  expect(html).toContain("2 stages");
  expect(html).not.toContain("Won by");
});

it("says so when there are no races", () => {
  const html = render({});

  expect(html).toContain("No race is running at the moment.");
  expect(html).toContain("No races are planned yet.");
  expect(html).toContain("No race has finished yet.");
});
