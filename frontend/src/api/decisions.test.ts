import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";

import { provisionalResultQuery } from "./decisions";
import type { StageDetails } from "./races";

afterEach(() => vi.unstubAllGlobals());

it("does not ask for a provisional result again after its confirmation", async () => {
  const fetch = vi.fn(async () => Response.json({ results: [], waypoints: [] }));
  vi.stubGlobal("fetch", fetch);
  const queryClient = new QueryClient();
  const stage = { id: 5, version: 1 } as StageDetails;
  const openPage = new QueryObserver(queryClient, provisionalResultQuery(stage));
  const closePage = openPage.subscribe(() => {});
  await vi.waitFor(() => expect(openPage.getCurrentResult().isSuccess).toBe(true));

  // Every change to a stage does this.
  await queryClient.invalidateQueries();

  expect(fetch).toHaveBeenCalledTimes(1);
  closePage();
});
