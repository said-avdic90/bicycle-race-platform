import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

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

function render(role: Role, changes: Partial<StageDetails> = {}): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["session"], { account: { id: 1, name: "Test User", role } });
  queryClient.setQueryData(["stage", "5"], { ...LIVE_STAGE, ...changes });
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

it("lets a commissaire only change events after the finish", () => {
  const page = render("commissaire", { state: "provisional", live: null });

  expect(page).not.toContain("Add event");
  expect(page).toContain("Edit");
});

it("shows only the events once the result is official", () => {
  const page = render("commissaire", { state: "official", live: null });

  expect(page).toContain("Wet corner");
  expect(page).not.toContain("<button");
});
