import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { expect, it } from "vitest";

import { Layout } from "./Layout";

function renderHeader(account: object | null): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["session"], { account });
  const router = createMemoryRouter([{ element: <Layout />, children: [{ path: "/" }] }]);
  const page = renderToString(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return page.slice(0, page.indexOf("</header>"));
}

it("has the post-MVP page in the navigation for guests, but no reset (DEMO-6)", () => {
  const header = renderHeader(null);

  expect(header).toContain('href="/post-mvp"');
  expect(header).not.toContain('href="/races"');
  expect(header).not.toContain("Reset DB");
});

it("has the post-MVP page and the reset in the navigation for signed-in users", () => {
  const header = renderHeader({ id: 1, name: "Test Fan", role: "fan" });

  expect(header).toContain('href="/post-mvp"');
  expect(header).toContain('href="/races"');
  expect(header).toContain("Reset DB");
});
