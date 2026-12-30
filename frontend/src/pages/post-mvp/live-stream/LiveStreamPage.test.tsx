import { renderToString } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { LiveStreamPage } from "./LiveStreamPage";

beforeEach(() => {
  vi.stubGlobal("document", { fullscreenEnabled: true });
});

afterEach(() => vi.unstubAllGlobals());

function render(prefersLessMotion: boolean): string {
  vi.stubGlobal("matchMedia", () => ({ matches: prefersLessMotion }));
  // React separates neighbouring texts with empty comments.
  return renderToString(
    <MemoryRouter>
      <LiveStreamPage />
    </MemoryRouter>,
  ).replaceAll("<!-- -->", "");
}

it("has the player, the statistics and a dot for every rider on the map", () => {
  const page = render(false);

  expect(page).toContain("Live · Coast Classic");
  expect(page).toContain("75.5 km to go");
  expect(page).toContain("Peloton +5:10");
  expect(page).toContain("Peloton · 49");
  expect(page.match(/<title>\d+ [^<]+<\/title>/g)).toHaveLength(64);
});

it("says that the race is made up", () => {
  expect(render(false)).toContain("A sketch with a made-up race.");
});

it("starts to move on its own only if the device allows motion", () => {
  expect(render(false)).toContain("Pause</button>");
  expect(render(true)).toContain("Play</button>");
});
