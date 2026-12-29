import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import type { Decision } from "../api/decisions";
import type { StageDetails } from "../api/races";
import type { Role } from "../api/session";
import { StageOverview } from "./StageOverview";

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
  live: {
    progress: { kilometre: 98, kilometres_per_second: 0 },
    clock: { speed: 30, is_running: true },
    groups: [],
    virtual_general: [],
  },
  events: [{ id: 1, version: 1, kind: "crash", kilometre: 91, note: "Wet corner", entries: [] }],
};
const PROVISIONAL: Partial<StageDetails> = { state: "provisional", live: null };
const OFFICIAL: Partial<StageDetails> = { state: "official", live: null };
const REOPENING: Decision = {
  id: 1,
  decided_at: "2026-06-12T18:00:00Z",
  commissaire_name: "Test Commissaire",
  old_state: "official",
  new_state: "provisional",
  reason: "Wrong photo finish",
};

function render(role: Role, changes: Partial<StageDetails> = {}): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["session"], { account: { id: 1, name: "Test User", role } });
  queryClient.setQueryData(["stage", "5"], { ...LIVE_STAGE, ...changes });
  queryClient.setQueryData(["provisional", 5, 1], { results: [], waypoints: [] });
  queryClient.setQueryData(["decisions", 5, 1], [REOPENING]);
  return renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <StageOverview stageId="5" />
      </MemoryRouter>
    </QueryClientProvider>,
  );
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

it("lets a commissaire only reopen an official result", () => {
  const page = render("commissaire", OFFICIAL);

  expect(page).toContain("Wet corner");
  expect(page).not.toContain("Edit");
  expect(page).not.toContain("Confirm official result");
  expect(page).toContain("Reopen the stage");
});

it("shows media the whole review without a way to decide", () => {
  const page = render("media", PROVISIONAL);

  expect(page).toContain("Only media and commissaires see all of it");
  expect(page).toContain("Wrong photo finish");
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
