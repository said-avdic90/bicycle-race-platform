import type { EditionSummary } from "../api/races";
import { EditionCard } from "./EditionCard";
import { EmptyMessage } from "./Messages";

interface EditionListProps {
  title: string;
  editions: EditionSummary[];
  emptyText: string;
}

export function EditionList({ title, editions, emptyText }: EditionListProps) {
  return (
    <section className="mt-8" aria-label={title}>
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      {editions.length === 0 ? (
        <EmptyMessage>{emptyText}</EmptyMessage>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {editions.map((edition) => (
            <EditionCard key={edition.id} edition={edition} />
          ))}
        </ul>
      )}
    </section>
  );
}
