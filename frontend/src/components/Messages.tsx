import { notifyManager, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

import { findRefreshError, retryFailedQueries } from "../api/queryClient";

export function LoadingMessage({ children }: { children: string }) {
  return (
    <p role="status" className="py-6 text-slate-600">
      {children}
    </p>
  );
}

export function ErrorMessage({ error }: { error: Error }) {
  const queryClient = useQueryClient();

  return (
    <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-4 text-red-900">
      <p>{error.message}</p>
      <button
        type="button"
        className="button-secondary mt-3"
        onClick={() => retryFailedQueries(queryClient)}
      >
        Try again
      </button>
    </div>
  );
}

/** A page keeps what it has loaded, also when a refresh fails. Then it says that it can be old. */
export function RefreshProblem() {
  const queryClient = useQueryClient();
  const error = useSyncExternalStore(
    (onChange) => queryClient.getQueryCache().subscribe(notifyManager.batchCalls(onChange)),
    () => findRefreshError(queryClient),
    () => findRefreshError(queryClient),
  );

  return (
    error && (
      <section aria-label="Connection problem" className="mb-6">
        <p className="mb-2 font-medium">This page may be out of date.</p>
        <ErrorMessage error={error} />
      </section>
    )
  );
}

export function EmptyMessage({ children }: { children: string }) {
  return (
    <p className="rounded-lg border border-dashed border-slate-300 p-4 text-slate-600">
      {children}
    </p>
  );
}
