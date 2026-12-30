import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";

import { NotFoundPage } from "../pages/not-found/NotFoundPage";
import { SignedInOnly } from "./SignedInOnly";

function render(path: string, account: object | null): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["session"], { account });
  return renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<SignedInOnly />}>
            <Route path="/races" element={<p>The races</p>} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it("sends a guest to the demo users instead of showing the page", () => {
  const page = render("/races", null);

  expect(page).toContain("Sign in to see this page");
  expect(page).toContain('href="/demo-users"');
  expect(page).not.toContain("The races");
});

it("shows the page to a signed-in user", () => {
  const page = render("/races", { id: 1, name: "Test Fan", role: "fan" });

  expect(page).toContain("The races");
  expect(page).not.toContain("Sign in to see this page");
});

it("leads home from an address that does not exist", () => {
  const page = render("/nothing-here", null);

  expect(page).toContain("Page not found");
  expect(page).toContain('href="/"');
});
