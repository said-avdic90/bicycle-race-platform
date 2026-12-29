import { useMutation, useQueryClient } from "@tanstack/react-query";

/** An action that changes something on the server. */
export function useChange<Input, Output = void>(change: (input: Input) => Promise<Output>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    // Also after a refusal, because then the page shows an old state.
    onSettled: () => queryClient.invalidateQueries(),
  });
}
