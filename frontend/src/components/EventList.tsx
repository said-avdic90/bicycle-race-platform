import type { LiveEvent } from "../api/liveEvents";
import { EVENT_NAMES } from "../format";
import { Icon } from "./Icon";
import { EmptyMessage } from "./Messages";
import { RiderLink } from "./ProfileLinks";

/** What the commissaire recorded, the latest first. */
export function EventList({ events }: { events: LiveEvent[] }) {
  return (
    <section aria-label="Events">
      <h2 className="mb-3 text-xl font-semibold">Events</h2>
      {events.length === 0 ? (
        <EmptyMessage>Nothing has been recorded.</EmptyMessage>
      ) : (
        <ul className="card-rows">
          {events.map((event) => (
            <li key={event.id} className="border-b border-line px-4 py-3 last:border-0">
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
    <div className="flex gap-3">
      <span className="mt-0.5 text-primary">
        <Icon name={event.kind} />
      </span>
      <div>
        <p>
          <span className="font-medium">{EVENT_NAMES[event.kind]}</span>{" "}
          <span className="text-sm text-muted tabular-nums">Km {event.kilometre}</span>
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
        {event.note && <p className="text-muted">{event.note}</p>}
      </div>
    </div>
  );
}
