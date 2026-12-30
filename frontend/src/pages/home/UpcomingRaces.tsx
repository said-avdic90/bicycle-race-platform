import type { EditionOutline } from "../../api/races";
import { EmptyMessage } from "../../components/Messages";
import { RaceCard } from "../../components/RaceCard";

export function UpcomingRaces({ editions }: { editions: EditionOutline[] }) {
  return (
    <section aria-label="Upcoming">
      <h2 className="text-xl font-semibold">Upcoming</h2>
      {editions.length === 0 ? (
        <div className="mt-3">
          <EmptyMessage>No races are planned yet.</EmptyMessage>
        </div>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted">Stage profiles are schematic.</p>
          <ul className="grid gap-3">
            {editions.map((edition) => (
              <RaceCard
                key={edition.id}
                edition={edition}
                to={`/races/${edition.id}`}
                hasStarted={false}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
