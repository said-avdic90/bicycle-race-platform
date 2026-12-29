import { useQuery } from "@tanstack/react-query";

import { get } from "./client";
import type { components } from "./schema";

type Home = components["schemas"]["Home"];

export function useHome() {
  return useQuery({ queryKey: ["home"], queryFn: () => get<Home>("/home") });
}
