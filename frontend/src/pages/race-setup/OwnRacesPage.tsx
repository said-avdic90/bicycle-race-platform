import { Link } from "react-router";

import { type OwnEdition, useOwnEditions } from "../../api/raceSetup";
import { DateTile } from "../../components/DateTile";
import { Icon } from "../../components/Icon";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { countStages, formatDateRange, RACE_TYPE_NAMES } from "../../format";

/** The workspace of an organiser: their own races, drafts included. */
export function OwnRacesPage() {
  const editions = useOwnEditions();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">Race setup</h1>
        <Link to="/setup/new" className="button-primary">
          <Icon name="plus" />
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
  const { start_date: start, end_date: end } = edition;

  return (
    <li className="card relative flex gap-4 p-4 transition-colors hover:border-control">
      <DateTile date={start} />
      <div>
        <h3 className="text-lg font-semibold">
          {/* The link covers the whole card. */}
          <Link to={`/setup/${edition.id}`} className="after:absolute after:inset-0">
            {edition.name} {edition.year}
          </Link>
        </h3>
        <p className="text-sm text-muted">
          {start && end ? formatDateRange(start, end) : "No dates yet"}
        </p>
        <p className="text-sm text-muted">
          {RACE_TYPE_NAMES[edition.type]}
          {edition.type === "multi_stage" && ` · ${countStages(edition.stage_count)}`}
        </p>
        {edition.is_published && <Changes canEdit={edition.can_edit} />}
      </div>
    </li>
  );
}

function Changes({ canEdit }: { canEdit: boolean }) {
  return (
    <p className="mt-2 flex items-center gap-1.5 text-sm">
      <Icon name={canEdit ? "pencil" : "lock"} />
      {canEdit ? "Can change until its first stage starts" : "Locked, because it has started"}
    </p>
  );
}
