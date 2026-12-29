import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { get } from "./client";
import { REFRESH_MS } from "./refresh";
import type { components } from "./schema";

type Schemas = components["schemas"];
export type EditionSummary = Schemas["EditionSummary"];
export type EditionDetails = Schemas["EditionDetails"];
export type EntrySummary = Schemas["EntrySummary"];
export type StageSummary = Schemas["StageSummary"];
export type StageDetails = Schemas["StageDetails"];
export type ResultRow = Schemas["ResultRow"];
export type WaypointSummary = Schemas["WaypointSummary"];
export type WaypointDetails = Schemas["WaypointDetails"];
export type LiveDetails = Schemas["LiveDetails"];
export type RaceProgress = Schemas["RaceProgress"];
export type GroupKind = Schemas["GroupKind"];
export type Standings = Schemas["Standings"];
export type ResultStatus = Schemas["ResultStatus"];

export function useEditions() {
  return useQuery({ queryKey: ["editions"], queryFn: () => get<Schemas["Editions"]>("/editions") });
}

export function useEdition(editionId: string) {
  return useQuery({
    queryKey: ["edition", editionId],
    queryFn: () => get<EditionDetails>(`/editions/${encodeURIComponent(editionId)}`),
    refetchInterval: (query) => (query.state.data?.status === "finished" ? false : REFRESH_MS),
  });
}

/** Standings after the given stage, or after the last official one. */
export function useStandings(editionId: number, afterStage: string | null = null) {
  const query = afterStage ? `?${new URLSearchParams({ after_stage: afterStage })}` : "";
  return useQuery({
    queryKey: ["standings", editionId, afterStage],
    queryFn: () => get<Standings>(`/editions/${editionId}/classifications${query}`),
    // The old table stays until the new one arrives, so the page does not jump.
    placeholderData: keepPreviousData,
  });
}

export function useStage(stageId: string) {
  return useQuery({
    queryKey: ["stage", stageId],
    queryFn: () => get<StageDetails>(`/stages/${encodeURIComponent(stageId)}`),
    refetchInterval: (query) => (query.state.data?.state === "official" ? false : REFRESH_MS),
  });
}
