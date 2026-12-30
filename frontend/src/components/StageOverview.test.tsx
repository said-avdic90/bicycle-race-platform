import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import type { Decision, Preview, ProvisionalReview } from "../api/decisions";
import type { EntrySummary, LiveDetails, ResultRow, StageDetails } from "../api/races";
import type { Role } from "../api/session";
import { StageOverview } from "./StageOverview";

const LIVE: LiveDetails = {
  progress: { kilometre: 98, kilometres_per_second: 0 },
  clock: { speed: 30, is_running: true },
  groups: [],
  virtual_general: [],
};
const LIVE_STAGE: StageDetails = {
  id: 5,
  number: 5,
  date: "2026-06-12",
  type: "mountain",
  distance_km: 140,
  state: "live",
  version: 1,
  edition_id: 1,
  edition_name: "Test Tour",
  edition_year: 2026,
  edition_type: "multi_stage",
  waypoints: [],
  results: [],
  start_problem: null,
  top_ten: [],
  live: LIVE,
  events: [{ id: 1, version: 1, kind: "crash", kilometre: 91, note: "Wet corner", entries: [] }],
};
const PROVISIONAL: Partial<StageDetails> = { state: "provisional", live: null };
const OFFICIAL: Partial<StageDetails> = { state: "official", live: null };
const RIDER: EntrySummary = {
  id: 7,
  bib_number: 21,
  rider_id: 3,
  rider_name: "Test Rider",
  team_id: 2,
  team_name: "Test Team",
};
const REVIEW: ProvisionalReview = {
  results: [
    { entry: RIDER, status: "FINISHED", position: 1, time_seconds: 14_591, gap_seconds: 0 },
  ],
  waypoints: [{ id: 4, kind: "sprint", category: null, kilometre: 28.5, places: [] }],
  absent_entry_ids: [],
};
const ABSENT_RIDER: ResultRow = {
  entry: { ...RIDER, id: 9, rider_name: "Absent Rider" },
  status: "DNS",
  position: null,
  time_seconds: null,
  gap_seconds: null,
};
const NOTHING = { state: null, status: null, position: null, time_seconds: null };
const REOPENING: Decision = {
  id: 1,
  decided_at: "2026-06-12T18:00:00Z",
  commissaire_name: "Test Commissaire",
  entry: null,
  waypoint: null,
  old_value: { ...NOTHING, state: "official" },
  new_value: { ...NOTHING, state: "provisional" },
  reason: "Wrong photo finish",
};
const DISQUALIFICATION: Decision = {
  ...REOPENING,
  id: 2,
  entry: RIDER,
  old_value: { ...NOTHING, status: "FINISHED", position: 1, time_seconds: 14_591 },
  new_value: { ...NOTHING, status: "DSQ" },
  reason: "Took a car",
};
const NEW_PLACE: Decision = {
  ...REOPENING,
  id: 3,
  entry: RIDER,
  waypoint: { id: 4, kind: "climb", category: 1, kilometre: 131 },
  old_value: { ...NOTHING, position: 2 },
  new_value: NOTHING,
};
const PREVIEW: Preview = {
  stages_before: 4,
  stages_after: 5,
  general: [{ position: 1, entry: RIDER, gap_seconds: 0, old_position: 3 }],
  leaving: [{ entry: { ...RIDER, id: 8, rider_name: "Leaving Rider" }, old_position: 1 }],
};

function render(role: Role, changes: Partial<StageDetails> = {}, review = REVIEW): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["session"], { account: { id: 1, name: "Test User", role } });
  queryClient.setQueryData(["stage", "5"], { ...LIVE_STAGE, ...changes });
  queryClient.setQueryData(["provisional", 5, 1], review);
  queryClient.setQueryData(["decisions", 5, 1], [NEW_PLACE, DISQUALIFICATION, REOPENING]);
  queryClient.setQueryData(["preview", 5, 1], PREVIEW);
  const page = renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <StageOverview stageId="5" />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // React separates neighbouring texts with empty comments.
  return page.replaceAll("<!-- -->", "");
}

it.each<Role>(["fan", "rider", "team_staff", "media", "organiser"])(
  "shows events to the role %s without a way to change them",
  (role) => {
    const page = render(role);

    expect(page).toContain("Wet corner");
    expect(page).not.toContain("Stage control");
    expect(page).not.toContain("<button");
  },
);

it("shows the groups with their gaps and hides the names of a large group", () => {
  const ride = (kind: "breakaway" | "peloton", size: number, gap_seconds: number) => ({
    kind,
    kilometre: 98,
    gap_seconds,
    entries: Array.from({ length: size }, (_, index) => ({ ...RIDER, id: gap_seconds + index })),
  });
  const live = { ...LIVE, groups: [ride("breakaway", 2, 0), ride("peloton", 6, 27)] };
  const page = render("fan", { live });

  expect(page).toContain("Breakaway · 2");
  expect(page).toContain("Peloton · 6");
  expect(page).toContain("+0:27");
  expect(page).not.toContain("Show 2 riders");
  expect(page).toContain("Show 6 riders");
});

it("shows the profile with the kilometres until the finish", () => {
  const page = render("fan");

  expect(page).toContain("Schematic profile");
  expect(page).toContain('42.0</span> <span class="text-muted">km to go');
  expect(page).toContain("98.0 of 140 km");
  expect(render("fan", PROVISIONAL)).not.toContain("Schematic profile");
});

it("says when the race is paused", () => {
  const clock = { speed: 30, is_running: false } as const;

  expect(render("fan")).not.toContain("Paused");
  expect(render("fan", { live: { ...LIVE, clock } })).toContain("Paused");
});

it("lets a commissaire run a live stage and record events", () => {
  const page = render("commissaire");

  expect(page).toContain("Stage control");
  expect(page).toContain("Add event");
  expect(page).toContain("Edit");
});

it("lets a commissaire change events and confirm the result after the finish", () => {
  const page = render("commissaire", PROVISIONAL);

  expect(page).not.toContain("Add event");
  expect(page).toContain("Edit");
  expect(page).toContain("Confirm official result");
});

it("lets a commissaire correct the result and see the effect before confirming it", () => {
  const page = render("commissaire", PROVISIONAL);

  expect(page).toContain('aria-label="Correct Test Rider"');
  expect(page).toContain("Correct the order: Sprint, 28.5 km");
  expect(page).toContain("compared with those after stage 4");
  expect(page).toContain("Up from</span> 3");
  expect(page).toContain("Leaving Rider (was 1)");
});

it("offers no correction for a rider who did not ride the stage", () => {
  const results = [...REVIEW.results, ABSENT_RIDER];
  const page = render("commissaire", PROVISIONAL, { ...REVIEW, results, absent_entry_ids: [9] });

  expect(page).toContain("Did not start");
  expect(page).toContain('aria-label="Correct Test Rider"');
  expect(page).not.toContain('aria-label="Correct Absent Rider"');
});

it("says when the confirmation does not change the standings yet", () => {
  const page = render("commissaire", { ...PROVISIONAL, number: 6 });

  expect(page).toContain("stay the same until every earlier stage is official");
});

it("shows a commissaire no effect in a one-day race", () => {
  const page = render("commissaire", { ...PROVISIONAL, edition_type: "one_day" });

  expect(page).toContain("Confirm official result");
  expect(page).not.toContain("Effect on the general classification");
  expect(page).not.toContain("counts in the standings");
});

it("lets a commissaire only reopen an official result", () => {
  const page = render("commissaire", OFFICIAL);

  expect(page).toContain("Wet corner");
  expect(page).not.toContain("Edit");
  expect(page).not.toContain("Confirm official result");
  expect(page).not.toContain("Correct Test Rider");
  expect(page).toContain("Reopen the stage");
});

it("shows media the whole review without a way to decide", () => {
  const page = render("media", PROVISIONAL);

  expect(page).toContain("Only media and commissaires see all of it");
  expect(page).toContain("Wrong photo finish");
  expect(page).toContain("Corrected Test Rider: result");
  expect(page).toContain("Before: place 1, 4:03:11. After: Disqualified.");
  expect(page).toContain("Corrected Test Rider: Climb, category 1, 131 km");
  expect(page).toContain("Before: place 2. After: no place.");
  expect(page).not.toContain("Effect on the general classification");
  expect(page).not.toContain("<button");
});

it.each<Role>(["fan", "rider", "team_staff", "organiser"])(
  "shows the role %s only the unofficial top 10 and no decisions",
  (role) => {
    const page = render(role, PROVISIONAL);

    expect(page).toContain("Unofficial top 10");
    expect(page).not.toContain("Decision log");
    expect(page).not.toContain("<button");
    expect(render(role, OFFICIAL)).not.toContain("Decision log");
  },
);
