import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { get, send } from "./client";
import type { components } from "./schema";

export type Account = components["schemas"]["AccountInfo"];
export type Role = components["schemas"]["Role"];
type Credentials = components["schemas"]["SignInRequest"];
type SessionInfo = components["schemas"]["SessionInfo"];

export function useSession() {
  return useQuery({ queryKey: ["session"], queryFn: () => get<SessionInfo>("/session") });
}

export function useSignIn() {
  return useSessionChange((credentials: Credentials) => send("POST", "/session", credentials));
}

export function useSignOut() {
  return useSessionChange(() => send("DELETE", "/session"));
}

function useSessionChange<Input>(change: (input: Input) => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    // Another role sees other data, so nothing loaded before may stay on the screen.
    onSuccess: () => queryClient.resetQueries(),
  });
}
