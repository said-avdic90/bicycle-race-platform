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

it.each(["live-stream", "fantasy-zone", "teams", "riders", "races"])("has a card that opens %s", (sketch) => {
  expect(page).toContain(`href="/post-mvp/${sketch}"`);
});
