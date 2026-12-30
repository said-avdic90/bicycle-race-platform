import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { chooseTheme } from "./theme";

const page = { documentElement: { dataset: {} as Record<string, string> } };
const storage = new Map<string, string>();

beforeEach(() => {
  page.documentElement.dataset = {};
  storage.clear();
  vi.stubGlobal("document", page);
  vi.stubGlobal("localStorage", {
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  // A device with the light theme.
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
});

afterEach(() => vi.unstubAllGlobals());

it("keeps a theme that differs from the device, also for the next visit", () => {
  chooseTheme("dark");

  expect(page.documentElement.dataset).toEqual({ theme: "dark" });
  expect(storage.get("theme")).toBe("dark");
});

it("follows the device again after going back to its theme", () => {
  chooseTheme("dark");
  chooseTheme("light");

  expect(page.documentElement.dataset).toEqual({});
  expect(storage.size).toBe(0);
});
