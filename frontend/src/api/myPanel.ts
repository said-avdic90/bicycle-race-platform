import { useQuery } from "@tanstack/react-query";

import { get } from "./client";
import { REFRESH_MS } from "./refresh";
import type { components } from "./schema";

type Schemas = components["schemas"];
export type MyRaces = Schemas["MyRaces"];
export type MyTeam = Schemas["MyTeam"];

export function useMyRaces() {
  return useQuery({
    queryKey: ["my-races"],
    queryFn: () => get<MyRaces>("/me/races"),
    refetchInterval: (query) => refreshInterval(query.state.data),
  });
}

export function useMyTeam() {
  return useQuery({
    queryKey: ["my-team"],
    queryFn: () => get<MyTeam>("/me/team"),
    refetchInterval: (query) => refreshInterval(query.state.data),
  });
}

function refreshInterval(panel: MyRaces | MyTeam | undefined): number | false {
  return panel?.current?.edition.status === "active" && REFRESH_MS;
}
