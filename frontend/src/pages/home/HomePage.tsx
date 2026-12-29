import { Link } from "react-router";

import { type EditionSummary, useHome } from "../../api/home";
import { useSession } from "../../api/session";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { EditionCard } from "./EditionCard";

export function HomePage() {
  const home = useHome();

  return (
    <>
      <h1 className="text-3xl font-semibold">Races</h1>
      <GuestInvitation />
      {home.isPending && <LoadingMessage>Loading races…</LoadingMessage>}
      {home.isError && (
        <div className="mt-6">
          <ErrorMessage error={home.error} />
        </div>
      )}
      {home.isSuccess && (
        <>
          <EditionList
            title="Active"
            editions={home.data.active}
            emptyText="No race is running at the moment."
          />
          <EditionList
            title="Upcoming"
            editions={home.data.upcoming}
            emptyText="No races are planned yet."
          />
        </>
      )}
    </>
  );
}

function GuestInvitation() {
  const session = useSession();

  if (!session.data || session.data.account) {
    return null;
  }
  return (
    <p className="mt-2 text-slate-700">
      <Link to="/demo-users" className="font-medium underline underline-offset-4">
        Sign in
      </Link>{" "}
      to follow the full race.
    </p>
  );
}

interface EditionListProps {
  title: string;
  editions: EditionSummary[];
  emptyText: string;
}

function EditionList({ title, editions, emptyText }: EditionListProps) {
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
