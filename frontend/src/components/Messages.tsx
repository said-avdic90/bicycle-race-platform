import { useQueryClient } from "@tanstack/react-query";

import { retryFailedQueries } from "../api/queryClient";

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

export function EmptyMessage({ children }: { children: string }) {
  return (
    <p className="rounded-lg border border-dashed border-slate-300 p-4 text-slate-600">
      {children}
    </p>
  );
}
