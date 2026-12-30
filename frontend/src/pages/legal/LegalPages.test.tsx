import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import { PrivacyPage } from "./PrivacyPage";
import { TermsPage } from "./TermsPage";

function render(page: React.ReactNode): string {
  // React separates neighbouring texts with empty comments.
  return renderToString(<MemoryRouter>{page}</MemoryRouter>).replaceAll("<!-- -->", "");
}

it("names everything that stays in the browser", () => {
  const page = render(<PrivacyPage />);

  expect(page).toContain("bicycle_race_session");
  expect(page).toContain("7 days");
  expect(page).toContain("Your theme");
  expect(page).toContain("How far you scrolled");
});

it("says what a reset deletes and that everyone stays signed in (DEMO-6)", () => {
  expect(render(<PrivacyPage />)).toContain("Everyone stays signed in.");
  expect(render(<TermsPage />)).toContain("Any signed-in user can reset the demo.");
});

it("links the privacy policy and the terms with each other", () => {
  expect(render(<PrivacyPage />)).toContain('href="/terms"');
  expect(render(<TermsPage />)).toContain('href="/privacy"');
});
