import { Link } from "react-router";

import { type OwnEdition, useOwnEditions } from "../../api/raceSetup";
import { Icon } from "../../components/Icon";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { RaceCard } from "../../components/RaceCard";

/** The workspace of an organiser: their own races, drafts included. */
export function OwnRacesPage() {
  const editions = useOwnEditions();

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Race setup</h1>
          <p className="mt-1 text-muted">Stage profiles are schematic.</p>
        </div>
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
        <ul className="grid gap-3">
          {editions.map((edition) => (
            <RaceCard
              key={edition.id}
              edition={edition}
              to={`/setup/${edition.id}`}
              hasStarted={!edition.can_edit}
            >
              {edition.is_published && <Changes canEdit={edition.can_edit} />}
            </RaceCard>
          ))}
        </ul>
      )}
    </section>
  );
}

function Changes({ canEdit }: { canEdit: boolean }) {
  return (
    <p className="mt-3 flex items-center gap-1.5 text-sm">
      <Icon name={canEdit ? "pencil" : "lock"} />
      {canEdit ? "Can change until its first stage starts" : "Locked, because it has started"}
    </p>
  );
}
