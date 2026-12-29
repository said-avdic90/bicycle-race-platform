import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";

import { findRefreshError, retryFailedQueries } from "./queryClient";

it("loads again everything that failed, and nothing else", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const outage = () => vi.fn().mockRejectedValueOnce(new Error("outage")).mockResolvedValue("ok");
  const [home, session, working] = [outage(), outage(), vi.fn().mockResolvedValue("ok")];
  await client.prefetchQuery({ queryKey: ["home"], queryFn: home });
  await client.prefetchQuery({ queryKey: ["session"], queryFn: session });
  await client.prefetchQuery({ queryKey: ["working"], queryFn: working });

  await retryFailedQueries(client);

  expect(client.getQueryData(["home"])).toBe("ok");
  expect(client.getQueryData(["session"])).toBe("ok");
  expect(working).toHaveBeenCalledTimes(1);
});

it("keeps what was loaded when a refresh fails, and says why it can be old", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const load = vi.fn().mockResolvedValueOnce("ok").mockRejectedValueOnce(new Error("outage"));
  const stage = new QueryObserver(client, { queryKey: ["stage"], queryFn: load });
  const close = stage.subscribe(() => undefined);

  await vi.waitFor(() => expect(stage.getCurrentResult().data).toBe("ok"));
  expect(findRefreshError(client)).toBeNull();

  await stage.refetch();

  expect(stage.getCurrentResult()).toMatchObject({ data: "ok", isLoadingError: false });
  expect(findRefreshError(client)?.message).toBe("outage");
  close();
});
