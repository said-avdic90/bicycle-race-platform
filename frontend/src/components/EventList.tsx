import type { LiveEvent } from "../api/liveEvents";
import { EVENT_NAMES } from "../format";
import { Log, LogEntry, LogItem, LogQuote } from "./Log";
import { EmptyMessage } from "./Messages";
import { RiderLink } from "./ProfileLinks";

// Red, brown and green are left to the state of the stage.
const COLORS: Record<LiveEvent["kind"], string> = {
  attack: "bg-accent text-on-accent",
  crash: "bg-primary text-on-primary",
  abandon: "bg-quiet text-muted",
  note: "bg-primary-soft text-primary",
};

/** What the commissaire recorded, the latest first. */
export function EventList({ events }: { events: LiveEvent[] }) {
  return (
    <section aria-label="Events">
      <h2 className="mb-3 text-xl font-semibold">Events</h2>
      {events.length === 0 ? (
        <EmptyMessage>Nothing has been recorded.</EmptyMessage>
      ) : (
        <Log>
          {events.map((event) => (
            <LogItem key={event.id}>
              <EventText event={event} />
            </LogItem>
          ))}
        </Log>
      )}
    </section>
  );
}

export function EventText({ event }: { event: LiveEvent }) {
  return (
    <LogEntry icon={event.kind} color={COLORS[event.kind]}>
      <p className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{EVENT_NAMES[event.kind]}</span>
        <span className="badge bg-quiet px-2 text-xs text-muted tabular-nums">
          Km {event.kilometre}
        </span>
      </p>
      {event.entries.length > 0 && (
        <ul className="mt-1">
          {event.entries.map((entry) => (
            <li key={entry.id}>
              <RiderLink id={entry.rider_id} name={entry.rider_name} />{" "}
              <span className="text-sm text-muted">{entry.team_name}</span>
            </li>
          ))}
        </ul>
      )}
      {event.note && <LogQuote>{event.note}</LogQuote>}
    </LogEntry>
  );
}
