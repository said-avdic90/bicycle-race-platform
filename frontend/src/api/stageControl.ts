import { useChange } from "./change";
import { send } from "./client";
import type { components } from "./schema";

export type ClockChange = components["schemas"]["ClockChange"];
export type Speed = ClockChange["speed"];

export function useStartStage(stageId: number) {
  return useChange(() => send("POST", `/stages/${stageId}/start`));
}

export function useChangeClock(stageId: number) {
  return useChange((change: ClockChange) => send("PATCH", `/stages/${stageId}/clock`, change));
}
