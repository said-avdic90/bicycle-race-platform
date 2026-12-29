import { QueryClient } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";

import { retryFailedQueries } from "./queryClient";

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
