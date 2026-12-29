import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";

import { get, send } from "./client";
import type { StageDetails } from "./races";
import type { components } from "./schema";
import { useStageChange } from "./stageControl";

type Schemas = components["schemas"];
export type Decision = Schemas["DecisionDetails"];

// Every decision gives the stage a new version. A page that polls the stage therefore gets new
// data after a decision, and one version never needs to be loaded twice. After a confirmation it
// could not be: the provisional result no longer exists.
const ONCE_PER_VERSION = { staleTime: "static", placeholderData: keepPreviousData } as const;

export function provisionalResultQuery(stage: StageDetails) {
  return queryOptions({
    queryKey: ["provisional", stage.id, stage.version],
    queryFn: () => get<Schemas["ProvisionalResultDetails"]>(`/stages/${stage.id}/provisional`),
    ...ONCE_PER_VERSION,
  });
}

export function useProvisionalResult(stage: StageDetails) {
  return useQuery(provisionalResultQuery(stage));
}

export function useDecisions(stage: StageDetails) {
  return useQuery({
    queryKey: ["decisions", stage.id, stage.version],
    queryFn: () => get<Decision[]>(`/stages/${stage.id}/decisions`),
    ...ONCE_PER_VERSION,
  });
}

export function useConfirmStage(stage: StageDetails) {
  return useStageChange(() =>
    send("POST", `/stages/${stage.id}/confirm`, { version: stage.version }),
  );
}

export function useReopenStage(stage: StageDetails) {
  return useStageChange((reason: string) =>
    send("POST", `/stages/${stage.id}/reopen`, { version: stage.version, reason }),
  );
}
