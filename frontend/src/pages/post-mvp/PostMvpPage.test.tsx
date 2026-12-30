import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { expect, it } from "vitest";

import { PostMvpPage } from "./PostMvpPage";

const page = renderToString(
  <MemoryRouter>
    <PostMvpPage />
  </MemoryRouter>,
);

it("says that nothing on these pages is real", () => {
  expect(page).toContain("Only sketches with made-up data.");
});

it("has a card that opens the live stream", () => {
  expect(page).toContain('href="/post-mvp/live-stream"');
});
