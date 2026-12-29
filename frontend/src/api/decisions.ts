import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";

import { useChange } from "./change";
import { get, send } from "./client";
import type { StageDetails } from "./races";
import type { components } from "./schema";

type Schemas = components["schemas"];
export type Decision = Schemas["DecisionDetails"];
export type Preview = Schemas["PreviewDetails"];
export type ProvisionalReview = Schemas["ProvisionalResultDetails"];
type ResultCorrection = Omit<Schemas["ResultCorrection"], "version">;
type WaypointCorrection = Omit<Schemas["WaypointCorrection"], "version">;

// Every decision that can change these answers gives the stage a new version. A page that polls
// the stage therefore gets new data after a decision, and one version never needs to be loaded
// twice. After a confirmation it could not be: the provisional result no longer exists.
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

/** The general classification as it will be after the confirmation. */
export function usePreview(stage: StageDetails) {
  return useQuery({
    queryKey: ["preview", stage.id, stage.version],
    queryFn: () => get<Preview>(`/stages/${stage.id}/preview`),
    ...ONCE_PER_VERSION,
  });
}

export function useDecisions(stage: StageDetails) {
  return useQuery({
    queryKey: ["decisions", stage.id, stage.version],
    queryFn: () => get<Decision[]>(`/stages/${stage.id}/decisions`),
    ...ONCE_PER_VERSION,
  });
}

export function useCorrectResult(stage: StageDetails, entryId: number) {
  return useChange((correction: ResultCorrection) =>
    send("PATCH", `/stages/${stage.id}/results/${entryId}`, {
      ...correction,
      version: stage.version,
    }),
  );
}

export function useCorrectWaypoint(stage: StageDetails, waypointId: number) {
  return useChange(({ entryId, ...correction }: WaypointCorrection & { entryId: number }) =>
    send("PATCH", `/waypoints/${waypointId}/results/${entryId}`, {
      ...correction,
      version: stage.version,
    }),
  );
}

export function useConfirmStage(stage: StageDetails) {
  return useChange(() =>
    send("POST", `/stages/${stage.id}/confirm`, { version: stage.version }),
  );
}

export function useReopenStage(stage: StageDetails) {
  return useChange((reason: string) =>
    send("POST", `/stages/${stage.id}/reopen`, { version: stage.version, reason }),
  );
}
