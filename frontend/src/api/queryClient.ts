import { QueryClient } from "@tanstack/react-query";

import { ApiError } from "./client";

const MAX_RETRIES = 2;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // A refusal such as "not allowed" stays the same, so only other problems are tried again.
      retry: (failures, error) =>
        failures < MAX_RETRIES && !(error instanceof ApiError && error.status < 500),
    },
  },
});

/** One outage usually stops several parts of a page, so all of them are loaded again. */
export function retryFailedQueries(client: QueryClient): Promise<void> {
  return client.refetchQueries({ predicate: (query) => query.state.status === "error" });
}

/** Why something on the page could not be refreshed, if it was loaded before. */
export function findRefreshError(client: QueryClient): Error | null {
  const failed = client
    .getQueryCache()
    .findAll({ type: "active" })
    .find(({ state }) => state.status === "error" && state.data !== undefined);
  return failed?.state.error ?? null;
}
