import { useQuery } from "@tanstack/react-query";

import { useChange } from "./change";
import { create, get, send } from "./client";
import type { components } from "./schema";

type Schemas = components["schemas"];
export type OwnEdition = Schemas["OwnEdition"];
export type OwnEditionDetails = Schemas["OwnEditionDetails"];
export type OwnStage = Schemas["StageOutline"];
export type RaceData = Schemas["RaceForm"];
export type StageData = Schemas["StageForm"];
export type WaypointData = Schemas["WaypointForm"];
export type Team = Schemas["TeamWithRiders"];
type NewEntries = Schemas["NewTeam"] | Schemas["NewRider"];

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

/** All teams with their current riders. */
export function useTeams() {
  return useQuery({ queryKey: ["teams"], queryFn: () => get<Team[]>("/teams") });
}

export function useAddEntries(editionId: number) {
  return useChange((entries: NewEntries) =>
    send("POST", `/editions/${editionId}/entries`, entries),
  );
}

export function useRemoveEntry() {
  return useChange((entryId: number) => send("DELETE", `/entries/${entryId}`));
}

export function usePublish(editionId: number) {
  return useChange(() => send("POST", `/editions/${editionId}/publish`));
}
