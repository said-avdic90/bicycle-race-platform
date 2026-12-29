import { useQuery } from "@tanstack/react-query";

import { get } from "./client";
import type { components } from "./schema";

export type DemoUser = components["schemas"]["DemoUser"];

export function useDemoUsers() {
  return useQuery({ queryKey: ["demo-users"], queryFn: () => get<DemoUser[]>("/demo-users") });
}
