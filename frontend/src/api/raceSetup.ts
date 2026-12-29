import { useQuery } from "@tanstack/react-query";

import { useChange } from "./change";
import { create, get, send } from "./client";
import type { components } from "./schema";

type Schemas = components["schemas"];
export type OwnEdition = Schemas["OwnEdition"];
export type OwnEditionDetails = Schemas["OwnEditionDetails"];
export type OwnStage = Schemas["OwnStage"];
export type RaceData = Schemas["RaceForm"];
export type StageData = Schemas["StageForm"];
export type WaypointData = Schemas["WaypointForm"];

export function useOwnEditions() {
  return useQuery({
    queryKey: ["own-editions"],
    queryFn: () => get<OwnEdition[]>("/me/editions"),
  });
}

export function useOwnEdition(editionId: string) {
  return useQuery({
    queryKey: ["own-edition", editionId],
    queryFn: () => get<OwnEditionDetails>(`/me/editions/${encodeURIComponent(editionId)}`),
  });
}

export function useCreateEdition() {
  return useChange((race: RaceData) => create<Schemas["CreatedEdition"]>("/editions", race));
}

export function useChangeEdition(editionId: number) {
  return useChange((race: RaceData) => send("PATCH", `/editions/${editionId}`, race));
}

export function useAddStage(editionId: number) {
  return useChange((stage: StageData) => send("POST", `/editions/${editionId}/stages`, stage));
}

export function useChangeStage(stageId: number) {
  return useChange((stage: StageData) => send("PATCH", `/stages/${stageId}`, stage));
}

export function useDeleteStage(stageId: number) {
  return useChange(() => send("DELETE", `/stages/${stageId}`));
}
