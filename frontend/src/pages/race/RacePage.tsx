import { Link, Outlet, useOutletContext, useParams } from "react-router";

import { type EditionDetails, useEdition } from "../../api/races";
import { FavouriteButton } from "../../components/FavouriteButton";
import { ErrorMessage, LoadingMessage } from "../../components/Messages";
import { Tabs } from "../../components/Tabs";
import { formatDateRange } from "../../format";
import { StageStrip } from "./StageStrip";

export function RacePage() {
  const { editionId = "" } = useParams();
  const edition = useEdition(editionId);

  if (edition.isPending) {
    return <LoadingMessage>Loading the race…</LoadingMessage>;
  }
  if (edition.isLoadingError) {
    return <ErrorMessage error={edition.error} />;
  }
  return (
    <>
      <p>
        <Link to="/races" className="underline underline-offset-4">
          All races
        </Link>
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold">
            {edition.data.name} {edition.data.year}
          </h1>
          <p className="mt-1 text-muted">
            {formatDateRange(edition.data.start_date, edition.data.end_date)}
          </p>
        </div>
        <FavouriteButton kind="race" id={edition.data.race_id} />
      </div>
      {edition.data.type === "multi_stage" && (
        <StageStrip key={edition.data.id} edition={edition.data} />
      )}
      <Tabs label="Race" tabs={tabsOf(edition.data)} />
      <Outlet context={edition.data} />
    </>
  );
}

/** The race loaded by the page around this one. */
export function useCurrentEdition(): EditionDetails {
  return useOutletContext<EditionDetails>();
}

function tabsOf(edition: EditionDetails) {
  return [
    { to: ".", title: edition.type === "one_day" ? "Result" : "Standings" },
    { to: "start-list", title: "Start list" },
  ];
}
