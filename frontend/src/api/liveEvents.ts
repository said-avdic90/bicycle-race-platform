import { useChange } from "./change";
import { send } from "./client";
import type { StageDetails } from "./races";
import type { components } from "./schema";

export type LiveEvent = StageDetails["events"][number];
export type LiveEventKind = LiveEvent["kind"];
export type EventData = components["schemas"]["NewEvent"];

export function useAddEvent(stageId: number) {
  return useChange((event: EventData) => send("POST", `/stages/${stageId}/events`, event));
}

export function useChangeEvent(event: LiveEvent) {
  return useChange((change: EventData) =>
    send("PATCH", `/events/${event.id}`, { ...change, version: event.version }),
  );
}

export function useDeleteEvent(eventId: number) {
  return useChange(() => send("DELETE", `/events/${eventId}`));
}
