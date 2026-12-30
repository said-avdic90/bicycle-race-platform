import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import type { Role } from "../api/session";
import { Footer } from "./Footer";

function render(role: Role | null): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["session"], { account: role && { id: 1, name: "Test User", role } });
  const footer = renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Footer onBackToTop={() => undefined} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // React separates neighbouring texts with empty comments.
  return footer.replaceAll("<!-- -->", "");
}

function linkTargets(footer: string): string[] {
  return [...footer.matchAll(/href="([^"]*)"/g)].map((match) => match[1] ?? "");
}

const PAGES: [role: Role | null, targets: string[]][] = [
  [null, ["/", "/post-mvp", "/demo-users"]],
  ["fan", ["/", "/races", "/post-mvp"]],
  ["media", ["/", "/races", "/post-mvp"]],
  ["commissaire", ["/", "/races", "/post-mvp"]],
  ["organiser", ["/", "/races", "/setup", "/post-mvp"]],
  ["rider", ["/", "/races", "/my-races", "/post-mvp"]],
  ["team_staff", ["/", "/races", "/my-team", "/post-mvp"]],
];

it.each(PAGES)("links only the pages that a role can open: %s", (role, targets) => {
  // The privacy policy and the terms are for everyone.
  expect(linkTargets(render(role))).toEqual([...targets, "/privacy", "/terms"]);
});

it("says that the data is fictional and how often it refreshes (DEMO-4, LIVE-1)", () => {
  const footer = render("fan");

  expect(footer).toContain("All riders, teams and races are fictional.");
  expect(footer).toContain("Results and standings refresh every 10 seconds.");
});
