import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import type { ActiveEdition } from "../../api/home";
import type { EditionOutline, EntrySummary, LiveDetails } from "../../api/races";
import type { Role } from "../../api/session";
import { describeRoad } from "./describeRoad";
import { HomePage } from "./HomePage";

const RIDER: EntrySummary = {
  id: 7,
  bib_number: 21,
  rider_id: 3,
  rider_name: "Test Rider",
  team_id: 2,
  team_name: "Test Team",
};
const TOUR: ActiveEdition = {
  id: 1,
  race_id: 11,
  name: "Test Tour",
  year: 2026,
  type: "multi_stage",
  status: "active",
  start_date: "2026-06-12",
  end_date: "2026-06-17",
  stage_count: 6,
  next_stage: {
    id: 5,
    number: 5,
    date: "2026-06-16",
    type: "mountain",
    distance_km: 140,
    state: "live",
  },
  waypoints: [{ id: 4, kind: "climb", category: 1, kilometre: 84 }],
  progress: { kilometre: 98, kilometres_per_second: 0 },
  top_ten: [{ entry: RIDER, position: 1, gap_seconds: 0 }],
};

const NEXT_RACE: EditionOutline = {
  id: 2,
  race_id: 12,
  name: "Next Classic",
  year: 2026,
  type: "one_day",
  status: "upcoming",
  start_date: "2026-07-01",
  end_date: "2026-07-01",
  stage_count: 1,
  next_stage: null,
  stages: [
    {
      id: 9,
      number: 1,
      date: "2026-07-01",
      type: "flat",
      distance_km: 187.5,
      state: "scheduled",
      waypoints: [],
    },
  ],
};

function render(
  role: Role | null,
  active: ActiveEdition[] = [TOUR],
  upcoming: EditionOutline[] = [],
): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["session"], { account: role && { name: "Test User", role } });
  queryClient.setQueryData(["home"], { active, upcoming });
  const html = renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // React separates neighbouring texts with empty comments.
  return html.replaceAll("<!-- -->", "");
}

function inState(state: "scheduled" | "provisional"): ActiveEdition {
  const stage = TOUR.next_stage;
  return {
    ...TOUR,
    next_stage: stage && { ...stage, state },
    progress: null,
    top_ten: state === "scheduled" ? [] : TOUR.top_ten,
  };
}

it("shows a guest the race, its profile and the live top 10", () => {
  const page = render(null);

  expect(page).toContain("Stage 5 of 6 · Mountain, 140 km · 16 June 2026");
  expect(page).toContain("42.0");
  expect(page).toContain("Cat. 1");
  expect(page).toContain("Schematic profile");
  expect(page).toContain("Live top 10");
  expect(page).toContain("Test Rider");
});

it("sends a guest to the sign-in, not to pages that need it", () => {
  const page = render(null);

  expect(page).toContain("Sign in to follow the race");
  expect(page).not.toContain('href="/stages/5"');
  expect(page).not.toContain('href="/riders/3"');
  expect(page).not.toContain('href="/races/1"');
});

it("takes a signed-in user to the stage, the race and the riders", () => {
  const page = render("rider");

  expect(page).not.toContain("Sign in");
  expect(page).toContain('href="/stages/5"');
  expect(page).toContain('href="/riders/3"');
  expect(page).toContain('href="/races/1"');
});

it("LIVE-8 marks the top 10 as unofficial after the finish", () => {
  const page = render(null, [inState("provisional")]);

  expect(page).toContain("Unofficial top 10");
  expect(page).not.toContain("km to go");
});

it("shows the next stage before it starts", () => {
  const page = render("commissaire", [inState("scheduled")]);

  expect(page).toContain("See the stage");
  expect(page).toContain("Cat. 1");
  expect(page).not.toContain("top 10");
});

it("says when no race is running", () => {
  expect(render(null, [])).toContain("No race is running at the moment.");
});

it("RACE-11 shows a guest what comes next, with a profile marked as schematic", () => {
  const page = render(null, [], [NEXT_RACE]);

  expect(page).toContain("Next Classic 2026");
  expect(page).toContain("One-day race · Flat, 187.5 km");
  // The drawing of a profile. The icons have another size.
  expect(page).toContain('viewBox="0 0 100 100"');
  expect(page).toContain("Stage profiles are schematic.");
});

it("says when nothing is planned", () => {
  const page = render(null, []);

  expect(page).toContain("No races are planned yet.");
  expect(page).not.toContain("schematic");
});

function group(kind: LiveDetails["groups"][number]["kind"], riders: number, gap: number) {
  return { kind, gap_seconds: gap, kilometre: 98, entries: Array(riders).fill(RIDER) };
}

it("describes the road in one sentence", () => {
  const breakaway = group("breakaway", 3, 0);
  const peloton = group("peloton", 50, 27);

  expect(describeRoad([breakaway, peloton])).toBe("Breakaway of 3 riders ahead of the peloton");
  expect(describeRoad([group("peloton", 50, 0), group("dropped", 4, 90)])).toBe(
    "Peloton of 50 riders in front",
  );
  expect(describeRoad([group("peloton", 54, 0)])).toBe("All riders are together");
  expect(describeRoad([])).toBeNull();
});
