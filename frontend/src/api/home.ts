import { useQuery } from "@tanstack/react-query";

import { get } from "./client";
import type { components } from "./schema";

export type EditionSummary = components["schemas"]["EditionSummary"];
export type StageSummary = components["schemas"]["StageSummary"];
type Home = components["schemas"]["Home"];

export function useHome() {
  return useQuery({ queryKey: ["home"], queryFn: () => get<Home>("/home") });
}
