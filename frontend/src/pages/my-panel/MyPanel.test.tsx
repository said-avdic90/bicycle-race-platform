import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import type { MyRaces, MyTeam } from "../../api/myPanel";
import type { EditionSummary } from "../../api/races";
import { MyRacesPage } from "./MyRacesPage";
import { MyTeamPage } from "./MyTeamPage";

const TOUR: EditionSummary = {
  id: 1,
  race_id: 11,
  name: "Test Tour",
  year: 2026,
  type: "multi_stage",
  status: "active",
  start_date: "2026-06-12",
  end_date: "2026-06-14",
  stage_count: 3,
  next_stage: {
    id: 3,
    number: 3,
    date: "2026-06-14",
    type: "flat",
    distance_km: 120,
    state: "scheduled",
  },
};
const CLASSIC: EditionSummary = {
  ...TOUR,
  id: 2,
  name: "Test Classic",
  type: "one_day",
  status: "finished",
  stage_count: 1,
  next_stage: null,
};
const TEAM = { id: 2, name: "Test Team" };

const STAGE = {
  stage_id: 1,
  stage_number: 1,
  stage_type: "mountain",
  status: "FINISHED",
  position: 3,
  gap_seconds: 12,
  general_place: 9,
} as const;
const MY_RACE: NonNullable<MyRaces["current"]> = {
  edition: TOUR,
  team: TEAM,
  after_stage: 2,
  place: 7,
  gap_seconds: 96,
  best_stage_place: 3,
  stages: [STAGE],
};
const TEAM_RACE: NonNullable<MyTeam["current"]> = {
  edition: TOUR,
  after_stage: 2,
  place: 4,
  stage_wins: 1,
  best_stage_place: 1,
  still_racing: 0,
  riders: [
    {
      entry: {
        id: 7,
        bib_number: 21,
        rider_id: 3,
        rider_name: "Test Rider",
        team_id: 2,
        team_name: "Test Team",
      },
      left_on_stage: 2,
      left_with_status: "DNF",
      stage_place: null,
      place: null,
      gap_seconds: null,
    },
  ],
};

function renderMyRaces(current: MyRaces["current"], others: MyRaces["other_races"] = []): string {
  const rider = { id: 3, name: "Test Rider", type: "climber" } as const;
  return render(["my-races"], { rider, current, other_races: others }, <MyRacesPage />);
}

function renderMyTeam(current: MyTeam["current"]): string {
  return render(["my-team"], { team: TEAM, current, other_races: [] }, <MyTeamPage />);
}

function render(key: string[], panel: MyRaces | MyTeam, page: React.ReactNode): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(key, panel);
  const html = renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{page}</MemoryRouter>
    </QueryClientProvider>,
  );
  // React separates neighbouring texts with empty comments.
  return html.replaceAll("<!-- -->", "");
}

it("shows a rider their standing, stages and what comes next", () => {
  const page = renderMyRaces(MY_RACE, [{ ...MY_RACE, edition: CLASSIC, place: 5 }]);

  expect(page).toContain("+1:36");
  expect(page).toContain("Stage 3 of 3 · Flat, 120 km");
  expect(page).toContain("Your stages");
  expect(page).toContain("GC 9th");
  expect(page).toContain("Mountain");
  expect(page).toContain("Other races");
  expect(page).toContain("5th");
});

it("tells a rider who left when that was", () => {
  const stage = { ...STAGE, status: "DNF", position: null, gap_seconds: null } as const;
  const page = renderMyRaces({ ...MY_RACE, place: null, gap_seconds: null, stages: [stage] });

  expect(page).toContain("Did not finish, stage 1");
});

it("says when a race has no official result yet", () => {
  const nothing = { after_stage: 0, place: null, gap_seconds: null, best_stage_place: null };
  const page = renderMyRaces({ ...MY_RACE, ...nothing, stages: [] });

  expect(page).toContain("No official result yet");
  expect(page).not.toContain("Gap to the leader");
  expect(renderMyTeam({ ...TEAM_RACE, after_stage: 0 })).toContain("No official result yet");
});

it("says that a race has not started instead of missing a result", () => {
  const edition: EditionSummary = { ...TOUR, status: "upcoming" };
  const nothing = { edition, after_stage: 0, place: null };

  for (const page of [
    renderMyRaces({ ...MY_RACE, ...nothing, stages: [] }),
    renderMyTeam({ ...TEAM_RACE, ...nothing }),
  ]) {
    expect(page).toContain("Not started yet");
    expect(page).not.toContain("No official result yet");
  }
});

it("opens each panel with whose it is", () => {
  const races = renderMyRaces(MY_RACE);
  expect(races).toContain("/placeholders/rider.svg");
  expect(races).toContain('href="/riders/3"');
  expect(races).toContain("Climber");

  const team = renderMyTeam(TEAM_RACE);
  expect(team).toContain("/placeholders/team.svg");
  expect(team).toContain('href="/teams/2"');
});

it("does not mention stages or the general classification in a one-day race", () => {
  const page = renderMyRaces({ ...MY_RACE, edition: CLASSIC });
  expect(page).toContain("Gap to the winner");
  expect(page).not.toContain("eneral classification");

  const team = renderMyTeam({ ...TEAM_RACE, edition: CLASSIC });
  expect(team).toContain("Best place");
  expect(team).not.toContain("classification");
  expect(team).not.toContain(", stage 2");
});

it("leads to the next stage, or to the race when it is over", () => {
  const during = renderMyRaces(MY_RACE);
  expect(during).toContain('href="/stages/3"');
  expect(during).toContain("See the stage");

  const after = renderMyRaces({ ...MY_RACE, edition: CLASSIC });
  expect(after).toContain("Finished");
  expect(after).toContain("See the result");
  expect(after).not.toContain('href="/stages/3"');
});

it("shows team staff every rider, also those who left", () => {
  const page = renderMyTeam(TEAM_RACE);

  expect(page).toContain("0 of 1");
  expect(page).toContain("Test Rider");
  expect(page).toContain("Did not finish, stage 2");
  expect(page).toContain("after stage 2");
});

it("explains an empty panel", () => {
  expect(renderMyRaces(null)).toContain("You are not in any race yet.");
  expect(renderMyTeam(null)).toContain("Your team is not in any race yet.");
});
