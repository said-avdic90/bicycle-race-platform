import { useQuery } from "@tanstack/react-query";

import { get } from "./client";
import { REFRESH_MS } from "./refresh";
import type { components } from "./schema";

type Schemas = components["schemas"];
export type RiderDetails = Schemas["RiderDetails"];
export type TeamDetails = Schemas["TeamDetails"];
export type RiderType = Schemas["RiderType"];

export function useRider(riderId: string) {
  return useQuery({
    queryKey: ["rider", riderId],
    queryFn: () => get<RiderDetails>(`/riders/${encodeURIComponent(riderId)}`),
    refetchInterval: REFRESH_MS,
  });
}

export function useTeam(teamId: string) {
  return useQuery({
    queryKey: ["team", teamId],
    queryFn: () => get<TeamDetails>(`/teams/${encodeURIComponent(teamId)}`),
    refetchInterval: REFRESH_MS,
  });
}
