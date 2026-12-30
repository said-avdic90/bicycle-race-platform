import type { ReactNode } from "react";
import { useSearchParams } from "react-router";

import { type Standings, useStandings } from "../../api/races";
import { FavouriteRiderName } from "../../components/FavouriteRiderName";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { TeamLink } from "../../components/ProfileLinks";
import { ResultTable } from "../../components/ResultTable";
import { formatGap, formatTime } from "../../format";
import { type Classification, CLASSIFICATIONS, isClassification } from "./classifications";
import { JerseyChoice } from "./JerseyChoice";
import { useCurrentEdition } from "./RacePage";

export function StandingsView() {
  const edition = useCurrentEdition();
  const [searchParams] = useSearchParams();
  const latest = useStandings(edition.id);
  // A reopened stage no longer has standings, but its number can still be in the address.
  const chosenStage = availableStage(searchParams.get("after"), latest.data?.after_stage);
  const standings = useStandings(edition.id, chosenStage);
  const chosen = searchParams.get("classification");
  const classification = isClassification(chosen) ? chosen : "general";
  const { title, explanation } = CLASSIFICATIONS[classification];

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
      <JerseyChoice standings={standings.data} current={classification} />
      <div className="mb-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div>
          <h2 className="text-xl font-semibold">{title} classification</h2>
          <p className="text-sm text-muted">{explanation}</p>
        </div>
        {latest.data && (
          <StageChoice
            stageCount={latest.data.after_stage}
            current={chosenStage ? Number(chosenStage) : latest.data.after_stage}
          />
        )}
      </div>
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
  const { title } = CLASSIFICATIONS[classification];
  const caption = `${title} classification after stage ${standings.after_stage}`;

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
            position: <Place position={row.position} />,
            name: <FavouriteRiderName entry={row.entry} hidesStarOnPhone />,
            values: timeAndGap(row),
          })}
        </ResultTable>
      );
    case "points":
    case "mountains":
      return (
        <ResultTable caption={caption} valueTitles={["Points"]} rows={standings[classification]}>
          {(row) => ({
            key: row.entry.id,
            position: <Place position={row.position} />,
            name: <FavouriteRiderName entry={row.entry} />,
            values: [<Main key="points">{row.points}</Main>],
          })}
        </ResultTable>
      );
    case "team":
      return (
        <ResultTable caption={caption} valueTitles={["Time", "Gap"]} rows={standings.team}>
          {(row) => ({
            key: row.team_id,
            position: <Place position={row.position} />,
            name: (
              <span className="font-medium">
                <TeamLink id={row.team_id} name={row.team_name} />
              </span>
            ),
            values: timeAndGap(row),
          })}
        </ResultTable>
      );
  }
}

/** The leader has the yellow of the leader's jersey. */
function Place({ position }: { position: number }) {
  return (
    <span
      className={`inline-flex size-7 items-center justify-center rounded-full text-sm font-semibold ${
        position === 1 ? "bg-accent text-header" : "bg-quiet text-ink"
      }`}
    >
      {position}
    </span>
  );
}

function timeAndGap(row: { time_seconds: number; gap_seconds: number }): ReactNode[] {
  return [
    <span key="time" className="text-muted">
      {formatTime(row.time_seconds)}
    </span>,
    <Main key="gap">{formatGap(row.gap_seconds)}</Main>,
  ];
}

/** The number that decides the place. */
function Main({ children }: { children: ReactNode }) {
  return <span className="font-medium">{children}</span>;
}
