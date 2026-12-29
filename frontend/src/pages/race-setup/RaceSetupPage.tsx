import { Link, useParams } from "react-router";

import { type OwnEditionDetails, useChangeEdition, useOwnEdition } from "../../api/raceSetup";
import { ControlPanel } from "../../components/ControlPanel";
import { ErrorMessage, LoadingMessage } from "../../components/Messages";
import { formatDateRange } from "../../format";
import { RaceForm } from "./RaceForm";
import { StageSetup } from "./StageSetup";

export function RaceSetupPage() {
  const { editionId = "" } = useParams();
  const edition = useOwnEdition(editionId);

  return (
    <>
      <p>
        <Link to="/setup" className="underline underline-offset-4">
          Race setup
        </Link>
      </p>
      {edition.isPending && <LoadingMessage>Loading the race…</LoadingMessage>}
      {edition.isError && (
        <div className="mt-6">
          <ErrorMessage error={edition.error} />
        </div>
      )}
      {edition.isSuccess && <RaceSetup edition={edition.data} />}
    </>
  );
}

function RaceSetup({ edition }: { edition: OwnEditionDetails }) {
  return (
    <>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4">
        <h1 className="text-3xl font-semibold">
          {edition.name} {edition.year}
        </h1>
        <span className="font-semibold text-slate-600">
          {edition.is_published ? "Published" : "Draft"}
        </span>
      </div>
      {edition.start_date && edition.end_date && (
        <p className="mt-1 text-slate-600">
          {formatDateRange(edition.start_date, edition.end_date)}
        </p>
      )}
      <Visibility edition={edition} />
      {edition.can_edit && <NameAndType edition={edition} />}
      <StageSetup edition={edition} />
    </>
  );
}

/** Who sees the race, and how long it can still change. */
function Visibility({ edition }: { edition: OwnEditionDetails }) {
  if (!edition.is_published) {
    return <p className="mt-4 mb-6">Only you can see this race until you publish it.</p>;
  }
  return (
    <p className="mt-4 mb-6">
      {edition.can_edit
        ? "Everyone can see this race. You can change it until its first stage starts. "
        : "The race has started, so it can no longer be changed. "}
      <Link to={`/races/${edition.id}`} className="underline underline-offset-4">
        Open the race page
      </Link>
    </p>
  );
}

function NameAndType({ edition }: { edition: OwnEditionDetails }) {
  const change = useChangeEdition(edition.id);

  return (
    <ControlPanel title="Name and type">
      <RaceForm
        race={edition}
        submitLabel="Save"
        isSaving={change.isPending}
        error={change.error}
        onSubmit={(race) => change.mutate(race)}
      >
        {change.isSuccess && <span role="status">Saved.</span>}
      </RaceForm>
    </ControlPanel>
  );
}
