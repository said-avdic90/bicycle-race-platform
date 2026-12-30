import { useState } from "react";

import type { RiderType } from "../../../api/profiles";
import { ShowAllButton } from "../../../components/ShowAllButton";
import { countRiders, RIDER_TYPE_NAMES } from "../../../format";
import { HOME_OF, KindMark } from "../charts/KindMark";
import { MiniColumns } from "../charts/MiniColumns";
import { Jersey } from "../Jersey";
import { SeasonRiderLink, SeasonTeamLink } from "../SeasonLinks";
import { SketchHeader } from "../SketchHeader";
import { SeasonPointsRule } from "../SeasonPointsRule";
import { SortableTable, type TableColumn } from "../SortableTable";
import { SEASON } from "../season/calendar";
import { TEAMS } from "../season/people";
import { RIDER_STATISTICS, type RiderStatistics } from "../season/riderStatistics";
import { RiderLeaders } from "./RiderLeaders";
import { StrengthMap } from "./StrengthMap";

const TYPES: RiderType[] = ["sprinter", "all_rounder", "climber"];
const ROWS_AT_FIRST = 20;
const MOST_POINTS_IN_A_RACE = Math.max(...RIDER_STATISTICS.flatMap((one) => one.pointsByRace));

const COLUMNS: TableColumn<RiderStatistics>[] = [
  {
    title: "Place",
    isNumber: true,
    lowestFirst: true,
    sortValue: ({ rank }) => rank,
    cell: ({ rank }) => rank,
  },
  {
    title: "Rider",
    lowestFirst: true,
    sortValue: ({ rider }) => rider.name,
    cell: ({ rider }) => (
      <span className="flex items-center gap-3">
        <Jersey team={rider.team.name} bib={rider.bib} size="size-9" />
        <span className="min-w-0">
          <span className="font-medium">
            <SeasonRiderLink rider={rider} />
          </span>
          <span className="block text-sm text-muted">
            <SeasonTeamLink team={rider.team} />
          </span>
        </span>
      </span>
    ),
  },
  {
    title: "Type",
    hidden: "on tablets",
    lowestFirst: true,
    sortValue: ({ rider }) => rider.type,
    cell: ({ rider }) => (
      <span className="flex items-center gap-2">
        <KindMark type={HOME_OF[rider.type]} />
        {RIDER_TYPE_NAMES[rider.type]}
      </span>
    ),
  },
  {
    title: "Race by race",
    hidden: "on tablets",
    cell: ({ pointsByRace }) => (
      <MiniColumns values={pointsByRace} highest={MOST_POINTS_IN_A_RACE} />
    ),
  },
  {
    title: "Stage wins",
    isNumber: true,
    hidden: "on phones",
    sortValue: ({ stageWins }) => stageWins,
    cell: ({ stageWins }) => stageWins,
  },
  {
    title: "First ten",
    isNumber: true,
    hidden: "on phones",
    sortValue: ({ topTens }) => topTens,
    cell: ({ topTens }) => topTens,
  },
  {
    title: "Average place",
    isNumber: true,
    lowestFirst: true,
    hidden: "on phones",
    sortValue: ({ averagePlace }) => averagePlace ?? Infinity,
    cell: ({ averagePlace }) => averagePlace?.toFixed(1) ?? "–",
  },
  {
    title: "Points",
    isNumber: true,
    sortValue: ({ points }) => points,
    cell: ({ points }) => <span className="font-semibold">{points}</span>,
  },
];

/** A sketch: every rider of a made-up season, to filter, sort and compare. */
export function RidersPage() {
  const [type, setType] = useState<RiderType | null>(null);
  const [teamId, setTeamId] = useState("");
  const [name, setName] = useState("");
  const [showsAll, setShowsAll] = useState(false);

  const shown = RIDER_STATISTICS.filter(
    ({ rider }) =>
      (type === null || rider.type === type) &&
      (teamId === "" || rider.team.id === teamId) &&
      rider.name.toLowerCase().includes(name.trim().toLowerCase()),
  );

  return (
    <>
      <SketchHeader
        back={{ to: "/post-mvp", title: "Post-MVP" }}
        title="Riders"
        text={`Who was strong in ${SEASON}, and on which roads.`}
        note="A sketch with a made-up season."
        facts={[
          { title: "Riders", value: String(RIDER_STATISTICS.length) },
          { title: "Won a stage", value: countWho(({ stageWins }) => stageWins > 0) },
          { title: "Won a race", value: countWho(({ racesWon }) => racesWon > 0) },
        ]}
      />
      <RiderLeaders />
      <div className="mt-8 mb-4 flex flex-wrap items-end gap-x-4 gap-y-3">
        <div role="group" aria-label="Type of rider" className="flex flex-wrap gap-2">
          {[null, ...TYPES].map((one) => (
            <button
              key={one}
              type="button"
              className="button-choice"
              aria-pressed={type === one}
              onClick={() => setType(one)}
            >
              {one === null ? "All" : `${RIDER_TYPE_NAMES[one]}s`}
            </button>
          ))}
        </div>
        <select
          aria-label="Team"
          className="text-field cursor-pointer"
          value={teamId}
          onChange={(event) => setTeamId(event.target.value)}
        >
          <option value="">All teams</option>
          {TEAMS.map((team) => (
            <option key={team.id} value={team.id}>
              {team.name}
            </option>
          ))}
        </select>
        <input
          type="search"
          aria-label="Name of a rider"
          placeholder="Name of a rider"
          className="text-field min-w-0 flex-1 basis-48 sm:max-w-64"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <p role="status" className="py-2 text-sm text-muted">
          {countRiders(shown.length)}
        </p>
      </div>
      {shown.length === 0 ? (
        <p className="card p-6 text-center text-muted">No rider fits. Try another team or name.</p>
      ) : (
        <>
          <StrengthMap riders={shown} />
          <h2 className="mt-8 mb-3 text-xl font-semibold">Ranking of the season</h2>
          <SortableTable
            caption="Riders of the season"
            columns={COLUMNS}
            rows={shown}
            rowsShown={showsAll ? undefined : ROWS_AT_FIRST}
            keyOf={({ rider }) => rider.id}
          />
          <ShowAllButton
            showsAll={showsAll}
            rowsAtFirst={ROWS_AT_FIRST}
            riderCount={shown.length}
            onChange={setShowsAll}
          />
          <SeasonPointsRule />
        </>
      )}
    </>
  );
}

function countWho(fits: (rider: RiderStatistics) => boolean): string {
  return String(RIDER_STATISTICS.filter(fits).length);
}
