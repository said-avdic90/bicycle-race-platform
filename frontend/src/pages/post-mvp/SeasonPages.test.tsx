import type { ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";

import { RacePage } from "./races/RacePage";
import { RacesPage } from "./races/RacesPage";
import { RiderPage } from "./riders/RiderPage";
import { RidersPage } from "./riders/RidersPage";
import { RACES } from "./season/season";
import { RIDERS, TEAMS } from "./season/people";
import { TeamPage } from "./teams/TeamPage";
import { TeamsPage } from "./teams/TeamsPage";

function render(path: string, address: string, page: ReactElement): string {
  return renderToString(
    <MemoryRouter initialEntries={[address]}>
      <Routes>
        <Route path={path} element={page} />
      </Routes>
    </MemoryRouter>,
  ).replaceAll("<!-- -->", "");
}

const openTeam = (id: string) => render("/teams/:teamId", `/teams/${id}`, <TeamPage />);
const openRider = (id: string) => render("/riders/:riderId", `/riders/${id}`, <RiderPage />);
const openRace = (id: string) => render("/races/:raceId", `/races/${id}`, <RacePage />);

describe("the lists", () => {
  it("link to every team", () => {
    const page = render("/", "/", <TeamsPage />);
    for (const { id } of TEAMS) {
      expect(page).toContain(`href="/post-mvp/teams/${id}"`);
    }
  });

  it("link to every rider", () => {
    const page = render("/", "/", <RidersPage />);
    for (const { id } of RIDERS) {
      expect(page).toContain(`href="/post-mvp/riders/${id}"`);
    }
    expect(page).toContain("Show all 64 riders");
  });

  it("link to every race", () => {
    const page = render("/", "/", <RacesPage />);
    for (const { id } of RACES) {
      expect(page).toContain(`href="/post-mvp/races/${id}"`);
    }
  });

  it.each([<TeamsPage key="teams" />, <RidersPage key="riders" />, <RacesPage key="races" />])(
    "say that the season is made up",
    (page) => {
      expect(render("/", "/", page)).toContain("A sketch with a made-up season.");
    },
  );
});

describe("the details", () => {
  it.each(TEAMS)("open for $name", ({ id, name }) => {
    expect(openTeam(id)).toContain(`${name}</h1>`);
  });

  it.each(RIDERS)("open for $name", ({ id, name }) => {
    expect(openRider(id)).toContain(`${name}</h1>`);
  });

  it.each(RACES)("open for $name", ({ id, name }) => {
    expect(openRace(id)).toContain(`${name}</h1>`);
  });

  it("show no classifications for a one-day race (CLS-4)", () => {
    expect(openRace("hill-classic")).not.toContain("Other classifications");
    expect(openRace("tour-of-the-rivers")).toContain("Other classifications");
  });

  it("compare the seasons of a rider only when there are more of them", () => {
    expect(openRider("simon-haldane")).toContain("2025 is the first season as a professional");
    expect(openRider("henrik-solvang")).not.toContain("is the first season as a professional");
  });

  it("say when there is no such page", () => {
    for (const page of [openTeam("nobody"), openRider("nobody"), openRace("nowhere")]) {
      expect(page).toContain("Page not found");
    }
  });
});
