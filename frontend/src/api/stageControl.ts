import { useMutation, useQueryClient } from "@tanstack/react-query";

import { send } from "./client";
import type { components } from "./schema";

export type ClockChange = components["schemas"]["ClockChange"];
export type Speed = ClockChange["speed"];

export function useStartStage(stageId: number) {
  return useStageChange(() => send("POST", `/stages/${stageId}/start`));
}

export function useChangeClock(stageId: number) {
  return useStageChange((change: ClockChange) => send("PATCH", `/stages/${stageId}/clock`, change));
}

export function useStageChange<Input>(change: (input: Input) => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    // Also after a refusal, because then the page shows an old state of the stage.
    onSettled: () => queryClient.invalidateQueries(),
  });
}
