import type { LiveEvent } from "../api/liveEvents";
import { EVENT_NAMES } from "../format";
import { EmptyMessage } from "./Messages";
import { RiderLink } from "./ProfileLinks";

/** What the commissaire recorded, the latest first. */
export function EventList({ events }: { events: LiveEvent[] }) {
  return (
    <section aria-label="Events">
      <h2 className="mt-8 mb-3 text-xl font-semibold">Events</h2>
      {events.length === 0 ? (
        <EmptyMessage>Nothing has been recorded.</EmptyMessage>
      ) : (
        <ul className="rounded-lg bg-white">
          {events.map((event) => (
            <li key={event.id} className="border-b border-slate-200 px-3 py-2 last:border-0">
              <EventText event={event} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function EventText({ event }: { event: LiveEvent }) {
  return (
    <div>
      <p>
        <span className="tabular-nums">Km {event.kilometre}</span> ·{" "}
        <span className="font-medium">{EVENT_NAMES[event.kind]}</span>
      </p>
      {event.entries.length > 0 && (
        <ul className="flex flex-wrap gap-x-3 gap-y-1">
          {event.entries.map((entry) => (
            <li key={entry.id}>
              <RiderLink id={entry.rider_id} name={entry.rider_name} />
            </li>
          ))}
        </ul>
      )}
      {event.note && <p className="text-slate-600">{event.note}</p>}
    </div>
  );
}
