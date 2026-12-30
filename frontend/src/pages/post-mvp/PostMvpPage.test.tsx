import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";

import { PostMvpPage } from "./PostMvpPage";

it("says that nothing on the page is real", () => {
  const page = renderToString(<PostMvpPage />);

  expect(page).toContain("Only sketches with made-up data.");
  expect(page).toContain("There are no sketches yet.");
});
