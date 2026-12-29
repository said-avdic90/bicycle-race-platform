import { useQuery } from "@tanstack/react-query";

import { get } from "./client";
import { REFRESH_MS } from "./refresh";
import type { components } from "./schema";

type Home = components["schemas"]["Home"];
export type ActiveEdition = Home["active"][number];

export function useHome() {
  return useQuery({
    queryKey: ["home"],
    queryFn: () => get<Home>("/home"),
    refetchInterval: REFRESH_MS,
  });
}
