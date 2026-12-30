import { expect, it } from "vitest";

import { scrollKey } from "./scrollKey";

it("keeps a separate place for every page opened by its address", () => {
  expect(scrollKey({ key: "default", pathname: "/races/1" })).toBe("/races/1");
  expect(scrollKey({ key: "default", pathname: "/terms" })).toBe("/terms");
});

it("keeps a separate place for every visit through a link", () => {
  expect(scrollKey({ key: "a1", pathname: "/races/1" })).toBe("a1");
});
