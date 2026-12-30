import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToString } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { expect, it } from "vitest";

import type { DemoUser } from "../../api/demoUsers";
import type { Account } from "../../api/session";
import { GuestOnly } from "../../components/GuestOnly";
import { DemoUsersPage } from "../demo-users/DemoUsersPage";
import { SignInPage } from "./SignInPage";

const FAN: DemoUser = {
  name: "Test Fan",
  role: "fan",
  username: "test.fan",
  password: "test-password",
};

function render(address: string, account: Account | null = null): string {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["session"], { account });
  queryClient.setQueryData(["demo-users"], [FAN]);
  return renderToString(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[address]}>
        <Routes>
          <Route element={<GuestOnly />}>
            <Route path="/demo-users" element={<DemoUsersPage />} />
            <Route path="/sign-in" element={<SignInPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it("leads from a demo user to the sign-in form", () => {
  expect(render("/demo-users")).toContain('href="/sign-in?user=test.fan"');
});

it("says what each role with a demo user can do, and what a guest sees", () => {
  const page = render("/demo-users");

  expect(page).toContain("saves favourites");
  expect(page).not.toContain("confirms results");
  expect(page).toContain("without signing in");
});

it("fills in the form for the chosen demo user", () => {
  const page = render("/sign-in?user=test.fan");

  expect(page).toContain("Test Fan");

  expect(page).toContain('value="test.fan"');
  expect(page).toContain('value="test-password"');
});

it.each(["/sign-in", "/sign-in?user=nobody"])("leaves the form empty at %s", (address) => {
  const page = render(address);

  expect(page).toContain('name="username"');
  expect(page).not.toContain("value=");
});

it.each(["/demo-users", "/sign-in"])("does not stay at %s after signing in", (address) => {
  expect(render(address, { id: 1, name: "Test Fan", role: "fan" })).toBe("");
});
