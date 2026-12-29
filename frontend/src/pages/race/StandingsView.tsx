import { Link, Navigate, useSearchParams } from "react-router";

import { type Standings, useStandings } from "../../api/races";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { TeamLink } from "../../components/ProfileLinks";
import { ResultTable, RiderName } from "../../components/ResultTable";
import { formatGap, formatTime } from "../../format";
import { useCurrentEdition } from "./RacePage";

const CLASSIFICATIONS = {
  general: "General",
  points: "Points",
  mountains: "Mountains",
  youth: "Youth",
  team: "Team",
};
type Classification = keyof typeof CLASSIFICATIONS;

const EXPLANATIONS: Record<Classification, string> = {
  general: "Total time minus time bonuses. The lowest time leads.",
  points: "Points at the finish and at sprints. The most points lead.",
  mountains: "Points at climbs. The most points lead.",
  youth: "The general classification for riders who turn 25 or less this year.",
  team: "The three best times of each team on every stage. The lowest time leads.",
};

export function StandingsView() {
  const edition = useCurrentEdition();
  const [searchParams] = useSearchParams();
  const latest = useStandings(edition.id);
  // A reopened stage no longer has standings, but its number can still be in the address.
  const chosenStage = availableStage(searchParams.get("after"), latest.data?.after_stage);
  const standings = useStandings(edition.id, chosenStage);
  const chosen = searchParams.get("classification");
  const classification = isClassification(chosen) ? chosen : "general";

  if (edition.type === "one_day") {
    return <Navigate to=".." relative="path" replace />;
  }
  if (standings.isLoadingError) {
    return <ErrorMessage error={standings.error} />;
  }
  if (latest.isPending) {
    return <LoadingMessage>Loading standings…</LoadingMessage>;
  }
  if (latest.data?.after_stage === 0) {
    return <EmptyMessage>Standings appear after the first official result.</EmptyMessage>;
  }
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <ClassificationLinks current={classification} />
        {latest.data && (
          <StageChoice
            stageCount={latest.data.after_stage}
            current={chosenStage ? Number(chosenStage) : latest.data.after_stage}
          />
        )}
      </div>
      <p className="mb-3 text-slate-600">{EXPLANATIONS[classification]}</p>
      {standings.data ? (
        <ClassificationTable standings={standings.data} classification={classification} />
      ) : (
        <LoadingMessage>Loading standings…</LoadingMessage>
      )}
    </>
  );
}

function availableStage(chosen: string | null, lastStage = 0): string | null {
  return Number(chosen) <= lastStage ? chosen : null;
}

function isClassification(value: string | null): value is Classification {
  return value !== null && Object.hasOwn(CLASSIFICATIONS, value);
}

function ClassificationLinks({ current }: { current: Classification }) {
  const [searchParams] = useSearchParams();

  return (
    <nav aria-label="Classifications" className="flex flex-wrap gap-2">
      {Object.entries(CLASSIFICATIONS).map(([classification, title]) => (
        <Link
          key={classification}
          to={`?${new URLSearchParams({ ...Object.fromEntries(searchParams), classification })}`}
          preventScrollReset
          aria-current={classification === current ? "page" : undefined}
          className="button-secondary aria-[current]:border-slate-900 aria-[current]:bg-slate-900 aria-[current]:text-white"
        >
          {title}
        </Link>
      ))}
    </nav>
  );
}

function StageChoice({ stageCount, current }: { stageCount: number; current: number }) {
  const [searchParams, setSearchParams] = useSearchParams();

  return (
    <label className="flex items-center gap-2">
      After
      <select
        className="text-field"
        value={current}
        onChange={(event) =>
          setSearchParams(
            { ...Object.fromEntries(searchParams), after: event.target.value },
            { preventScrollReset: true },
          )
        }
      >
        {Array.from({ length: stageCount }, (_, index) => (
          <option key={index} value={index + 1}>
            stage {index + 1}
          </option>
        ))}
      </select>
    </label>
  );
}

interface ClassificationTableProps {
  standings: Standings;
  classification: Classification;
}

function ClassificationTable({ standings, classification }: ClassificationTableProps) {
  const caption = `${CLASSIFICATIONS[classification]} classification after stage ${standings.after_stage}`;

  if (standings[classification].length === 0) {
    return <EmptyMessage>Nobody is in this classification yet.</EmptyMessage>;
  }
  switch (classification) {
    case "general":
    case "youth":
      return (
        <ResultTable caption={caption} valueTitles={["Time", "Gap"]} rows={standings[classification]}>
          {(row) => ({
            key: row.entry.id,
            position: row.position,
            name: <RiderName entry={row.entry} />,
            values: [formatTime(row.time_seconds), formatGap(row.gap_seconds)],
          })}
        </ResultTable>
      );
    case "points":
    case "mountains":
      return (
        <ResultTable caption={caption} valueTitles={["Points"]} rows={standings[classification]}>
          {(row) => ({
            key: row.entry.id,
            position: row.position,
            name: <RiderName entry={row.entry} />,
            values: [String(row.points)],
          })}
        </ResultTable>
      );
    case "team":
      return (
        <ResultTable caption={caption} valueTitles={["Time", "Gap"]} rows={standings.team}>
          {(row) => ({
            key: row.team_id,
            position: row.position,
            name: (
              <span className="font-medium">
                <TeamLink id={row.team_id} name={row.team_name} />
              </span>
            ),
            values: [formatTime(row.time_seconds), formatGap(row.gap_seconds)],
          })}
        </ResultTable>
      );
  }
}
