import { Link, NavLink, Outlet, useOutletContext, useParams } from "react-router";

import { type EditionDetails, useEdition, useStandings } from "../../api/races";
import { ErrorMessage, LoadingMessage } from "../../components/Messages";
import { RiderLink } from "../../components/ProfileLinks";
import { formatDateRange, formatGap } from "../../format";

export function RacePage() {
  const { editionId = "" } = useParams();
  const edition = useEdition(editionId);

  if (edition.isPending) {
    return <LoadingMessage>Loading the race…</LoadingMessage>;
  }
  if (edition.isError) {
    return <ErrorMessage error={edition.error} />;
  }
  return (
    <>
      <p>
        <Link to="/races" className="underline underline-offset-4">
          All races
        </Link>
      </p>
      <h1 className="mt-2 text-3xl font-semibold">
        {edition.data.name} {edition.data.year}
      </h1>
      <p className="mt-1 text-slate-600">
        {formatDateRange(edition.data.start_date, edition.data.end_date)}
      </p>
      {edition.data.type === "multi_stage" && <Leader edition={edition.data} />}
      <Tabs edition={edition.data} />
      <Outlet context={edition.data} />
    </>
  );
}

/** The race loaded by the page around this one. */
export function useCurrentEdition(): EditionDetails {
  return useOutletContext<EditionDetails>();
}

/** Who leads and by how much, the first thing a fan wants to know. */
function Leader({ edition }: { edition: EditionDetails }) {
  const standings = useStandings(edition.id);
  const [first, second] = standings.data?.general ?? [];

  if (!standings.data || !first) {
    return null;
  }
  return (
    <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 p-4">
      <strong className="font-semibold">
        <RiderLink id={first.entry.rider_id} name={first.entry.rider_name} />
      </strong>{" "}
      {edition.status === "finished" ? "won" : "leads"}
      {second && (
        <>
          {" ahead of "}
          <RiderLink id={second.entry.rider_id} name={second.entry.rider_name} />
          {` (${formatGap(second.gap_seconds)})`}
        </>
      )}
      {edition.status !== "finished" && ` after stage ${standings.data.after_stage}`}.
    </p>
  );
}

function Tabs({ edition }: { edition: EditionDetails }) {
  const tabs =
    edition.type === "one_day"
      ? [
          { to: ".", title: "Result" },
          { to: "start-list", title: "Start list" },
        ]
      : [
          { to: ".", title: "Stages" },
          { to: "standings", title: "Standings" },
          { to: "start-list", title: "Start list" },
        ];

  return (
    <nav aria-label="Race" className="mt-6 mb-6 flex gap-6 border-b border-slate-300">
      {tabs.map((tab) => (
        <NavLink key={tab.to} to={tab.to} end className="tab">
          {tab.title}
        </NavLink>
      ))}
    </nav>
  );
}
