import { Link } from "react-router";

import { type OwnEdition, useOwnEditions } from "../../api/raceSetup";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { formatDateRange, RACE_TYPE_NAMES } from "../../format";

/** The workspace of an organiser: their own races, drafts included. */
export function OwnRacesPage() {
  const editions = useOwnEditions();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Race setup</h1>
        <Link to="/setup/new" className="button-primary">
          New race
        </Link>
      </div>
      {editions.isPending && <LoadingMessage>Loading your races…</LoadingMessage>}
      {editions.isLoadingError && (
        <div className="mt-6">
          <ErrorMessage error={editions.error} />
        </div>
      )}
      {editions.data && (
        <>
          <OwnRaces
            title="Drafts"
            editions={editions.data.filter((edition) => !edition.is_published)}
            emptyText="You have no drafts."
          />
          <OwnRaces
            title="Published"
            editions={editions.data.filter((edition) => edition.is_published)}
            emptyText="You have not published a race yet."
          />
        </>
      )}
    </>
  );
}

interface OwnRacesProps {
  title: string;
  editions: OwnEdition[];
  emptyText: string;
}

function OwnRaces({ title, editions, emptyText }: OwnRacesProps) {
  return (
    <section className="mt-8" aria-label={title}>
      <h2 className="mb-3 text-xl font-semibold">{title}</h2>
      {editions.length === 0 ? (
        <EmptyMessage>{emptyText}</EmptyMessage>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {editions.map((edition) => (
            <OwnRaceCard key={edition.id} edition={edition} />
          ))}
        </ul>
      )}
    </section>
  );
}

function OwnRaceCard({ edition }: { edition: OwnEdition }) {
  const stages = edition.stage_count === 1 ? "1 stage" : `${edition.stage_count} stages`;

  return (
    <li className="relative rounded-lg border border-slate-200 bg-white p-4 shadow-sm hover:border-slate-400">
      <h3 className="text-lg font-semibold">
        {/* The link covers the whole card. */}
        <Link to={`/setup/${edition.id}`} className="after:absolute after:inset-0">
          {edition.name} {edition.year}
        </Link>
      </h3>
      <p className="text-slate-600">
        {edition.start_date && edition.end_date
          ? formatDateRange(edition.start_date, edition.end_date)
          : "No dates yet"}
      </p>
      <p className="mt-3 border-t border-slate-200 pt-3 text-slate-600">
        {RACE_TYPE_NAMES[edition.type]}
        {edition.type === "multi_stage" && `, ${stages}`}
        {!edition.can_edit && ". Locked, because it has started."}
      </p>
    </li>
  );
}
