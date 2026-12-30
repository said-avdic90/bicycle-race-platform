import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import type { Favourites, FavouriteStanding } from "../../api/favourites";
import type { EditionSummary } from "../../api/races";
import type { Role } from "../../api/session";
import { FavouriteButton, FavouriteStar } from "../../components/FavouriteButton";
import { FavouriteList } from "./FavouriteList";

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
    state: "live",
  },
};
const STANDING: FavouriteStanding = {
  edition: TOUR,
  after_stage: 2,
  place: 7,
  left_on_stage: null,
  left_with_status: null,
};
const NOTHING: Favourites = { riders: [], teams: [], races: [] };
const SAVED: Favourites = {
  riders: [
    {
      rider: { id: 3, name: "Test Rider", type: "climber" },
      team: { id: 2, name: "Test Team" },
      standing: STANDING,
    },
  ],
  teams: [{ team: { id: 2, name: "Test Team" }, standing: { ...STANDING, place: null } }],
  races: [TOUR],
};

function render(page: ReactNode, favourites: Favourites, role: Role | null = "fan"): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["session"], { account: role && { name: "Test User", role } });
  queryClient.setQueryData(["favourites"], favourites);
  const html = renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>{page}</MemoryRouter>
    </QueryClientProvider>,
  );
  // React separates neighbouring texts with empty comments.
  return html.replaceAll("<!-- -->", "");
}

function withStanding(changes: Partial<FavouriteStanding>): Favourites {
  const [rider] = SAVED.riders;
  return { ...NOTHING, riders: rider ? [{ ...rider, standing: { ...STANDING, ...changes } }] : [] };
}

it("shows a fan how the favourites are doing", () => {
  const page = render(<FavouriteList />, SAVED);

  expect(page).toContain("Test Rider");
  expect(page).toContain("7th");
  expect(page).toContain("General classification after stage 2");
  expect(page).toContain("No place in the team classification");
  expect(page).toContain("Live now");
});

it("takes a fan from each card to the page of the favourite", () => {
  const page = render(<FavouriteList />, SAVED);

  for (const path of ["/riders/3", "/teams/2", "/races/1"]) {
    expect(page).toContain(`href="${path}"`);
  }
});

it("has a yellow ring only for a favourite in first place", () => {
  expect(render(<FavouriteList />, withStanding({ place: 1 }))).toContain("ring-accent");
  expect(render(<FavouriteList />, withStanding({ place: 2 }))).not.toContain("ring-accent");
});

it("explains why a rider has no place", () => {
  const left = { place: null, left_on_stage: 2, left_with_status: "DNF" } as const;
  expect(render(<FavouriteList />, withStanding(left))).toContain("Did not finish, stage 2");

  const early = { place: null, after_stage: 0 };
  expect(render(<FavouriteList />, withStanding(early))).toContain("No official result yet");
});

it("says when a race that has not started begins", () => {
  const edition: EditionSummary = { ...TOUR, status: "upcoming", start_date: "2026-07-01" };
  const page = render(<FavouriteList />, withStanding({ edition, place: null, after_stage: 0 }));

  expect(page).toContain("Starts on 1 July 2026");
  expect(page).not.toContain("No official result yet");
});

it("does not mention a classification in a one-day race", () => {
  const edition: EditionSummary = { ...TOUR, type: "one_day", status: "finished" };
  const page = render(<FavouriteList />, withStanding({ edition, after_stage: 1 }));

  expect(page).toContain("7th");
  expect(page).not.toContain("classification");
});

it("tells a fan without favourites how to save one", () => {
  expect(render(<FavouriteList />, NOTHING)).toContain("Nothing saved yet");
});

it.each([
  ["rider", 3],
  ["team", 2],
  ["race", 11],
] as const)("offers to add or remove a %s", (kind, id) => {
  const button = <FavouriteButton kind={kind} id={id} />;

  expect(render(button, NOTHING)).toContain(`Add ${kind} to favourites`);
  expect(render(button, SAVED)).toContain(`Remove ${kind} from favourites`);
});

it("says in a list whether the star is on", () => {
  const star = <FavouriteStar riderId={3} name="Test Rider" />;

  expect(render(star, NOTHING)).toContain('aria-pressed="false"');
  expect(render(star, SAVED)).toContain('aria-pressed="true"');
});

it.each([null, "rider", "media", "commissaire"] as const)("has no favourites for %s", (role) => {
  const page = (
    <>
      <FavouriteList />
      <FavouriteButton kind="rider" id={3} />
      <FavouriteStar riderId={3} name="Test Rider" />
    </>
  );
  expect(render(page, SAVED, role)).toBe("");
});
