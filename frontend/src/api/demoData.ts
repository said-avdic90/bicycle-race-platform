import { useMutation, useQueryClient } from "@tanstack/react-query";

import { send } from "./client";

/** Everything loaded before is gone, so the whole page starts again. */
export function useResetDemoData(onReset: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => send("POST", "/demo-data/reset"),
    onSuccess: () => {
      onReset();
      return queryClient.resetQueries();
    },
  });
}
