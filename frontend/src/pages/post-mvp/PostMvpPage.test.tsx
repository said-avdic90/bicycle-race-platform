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

it("ends with a card that opens nothing", () => {
  const cards = page.split("<li");

  expect(cards.at(-1)).toContain("Coming soon");
  expect(cards.at(-1)).not.toContain("<a");
});
