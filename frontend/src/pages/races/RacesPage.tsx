import { type ListedEdition, useEditions } from "../../api/races";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { RaceCard } from "../../components/RaceCard";
import { RaceLeader } from "../../components/RaceLeader";
import { CurrentRace } from "./CurrentRace";

export function RacesPage() {
  const editions = useEditions();

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">All races</h1>
      <p className="mt-1 mb-6 text-muted">Stage profiles are schematic.</p>
      {editions.isPending && <LoadingMessage>Loading races…</LoadingMessage>}
      {editions.isLoadingError && <ErrorMessage error={editions.error} />}
      {editions.data && (
        <div className="grid gap-8">
          <section aria-label="Active" className="grid gap-4">
            {editions.data.active.length === 0 && (
              <EmptyMessage>No race is running at the moment.</EmptyMessage>
            )}
            {editions.data.active.map((edition) => (
              <CurrentRace key={edition.id} edition={edition} />
            ))}
          </section>
          <RaceCards
            title="Upcoming"
            editions={editions.data.upcoming}
            emptyText="No races are planned yet."
          />
          <RaceCards
            title="Finished"
            editions={editions.data.finished}
            emptyText="No race has finished yet."
          />
        </div>
      )}
    </>
  );
}

interface RaceCardsProps {
  title: string;
  editions: ListedEdition[];
  emptyText: string;
}

function RaceCards({ title, editions, emptyText }: RaceCardsProps) {
  return (
    <section aria-label={title}>
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      {editions.length === 0 ? (
        <EmptyMessage>{emptyText}</EmptyMessage>
      ) : (
        <ul className="grid gap-3">
          {editions.map((edition) => (
            <RaceCard
              key={edition.id}
              edition={edition}
              to={`/races/${edition.id}`}
              hasStarted={edition.status === "finished"}
            >
              {edition.leader && (
                // Above the link of the card, because the rider has a link of their own.
                <div className="relative z-10 mt-4 w-fit">
                  <RaceLeader leader={edition.leader} text="Won by" mutedText="text-muted" />
                </div>
              )}
            </RaceCard>
          ))}
        </ul>
      )}
    </section>
  );
}
