import { useState } from "react";

import { ChartCard } from "../charts/ChartCard";
import { MiniColumns } from "../charts/MiniColumns";
import { OrderChart } from "../charts/OrderChart";
import { Jersey } from "../Jersey";
import { formatCount } from "../numbers";
import { SeasonRiderLink, SeasonTeamLink } from "../SeasonLinks";
import { SketchHeader } from "../SketchHeader";
import { SortableTable, type TableColumn } from "../SortableTable";
import { SEASON } from "../season/calendar";
import { RACES } from "../season/season";
import { runningTotals } from "../season/seasonPoints";
import { TEAM_STATISTICS, type TeamStatistics } from "../season/teamStatistics";
import { SeasonPointsRule } from "../SeasonPointsRule";

const RACE_COLUMNS = RACES.map(({ name, shortName }) => ({ label: shortName, name: `After ${name}` }));
const LEADER_POINTS = TEAM_STATISTICS[0]?.points ?? 0;
const LEAD = LEADER_POINTS - (TEAM_STATISTICS[1]?.points ?? 0);
const MOST_POINTS_IN_A_RACE = Math.max(...TEAM_STATISTICS.flatMap((one) => one.pointsByRace));

const COLUMNS: TableColumn<TeamStatistics>[] = [
  {
    title: "Place",
    isNumber: true,
    lowestFirst: true,
    sortValue: ({ rank }) => rank,
    cell: ({ rank }) => rank,
  },
  {
    title: "Team",
    sortValue: ({ team }) => team.name,
    lowestFirst: true,
    cell: ({ team, riders }) => (
      <span className="flex items-center gap-3">
        <Jersey team={team.name} bib={riders[0]?.rider.bib ?? 0} size="size-10" />
        <span className="font-medium">
          <SeasonTeamLink team={team} />
        </span>
      </span>
    ),
  },
  {
    title: "Race by race",
    hidden: "on phones",
    cell: ({ pointsByRace }) => (
      <MiniColumns values={pointsByRace} highest={MOST_POINTS_IN_A_RACE} />
    ),
  },
  {
    title: "Best rider",
    hidden: "on tablets",
    cell: ({ riders }) => riders[0] && <SeasonRiderLink rider={riders[0].rider} />,
  },
  {
    title: "Races won",
    isNumber: true,
    hidden: "on tablets",
    sortValue: ({ racesWon }) => racesWon,
    cell: ({ racesWon }) => racesWon,
  },
  {
    title: "Stage wins",
    isNumber: true,
    hidden: "on phones",
    sortValue: ({ stageWins }) => stageWins,
    cell: ({ stageWins }) => stageWins,
  },
  {
    title: "Podiums",
    isNumber: true,
    hidden: "on phones",
    sortValue: ({ podiums }) => podiums,
    cell: ({ podiums }) => podiums,
  },
  {
    title: "Points",
    isNumber: true,
    sortValue: ({ points }) => points,
    cell: ({ points }) => <span className="font-semibold">{formatCount(points)}</span>,
  },
];

/** A sketch: all teams of a made-up season, and how their fight went. */
export function TeamsPage() {
  const [chosenId, setChosenId] = useState(TEAM_STATISTICS[0]?.team.id ?? "");
  const rows = TEAM_STATISTICS.map(({ team, rankByRace, pointsByRace }) => ({
    id: team.id,
    name: team.name,
    places: rankByRace,
    details: runningTotals(pointsByRace).map((points) => `${formatCount(points)} points`),
  }));

  return (
    <>
      <SketchHeader
        back={{ to: "/post-mvp", title: "Post-MVP" }}
        title="Teams"
        text={`Who was the best team of ${SEASON}, and how the season got there.`}
        note="A sketch with a made-up season."
        facts={[
          { title: "Teams", value: String(TEAM_STATISTICS.length) },
          { title: "Races", value: String(RACES.length) },
          { title: "Points ahead of 2nd", value: String(LEAD) },
        ]}
      />
      <ChartCard
        title="The fight for first place"
        text="The order of the teams after every race. Choose a team to follow it."
        data={{
          titles: ["Team", ...RACES.map(({ shortName }) => shortName)],
          rows: rows.map(({ name, places }) => [name, ...places]),
        }}
      >
        <OrderChart
          label="The order of the teams. The arrow keys move between the races."
          columns={RACE_COLUMNS}
          rows={rows}
          chosenId={chosenId}
          onChoose={setChosenId}
        />
      </ChartCard>
      <h2 className="mt-8 mb-3 text-xl font-semibold">All teams</h2>
      <SortableTable
        caption="All teams of the season"
        columns={COLUMNS}
        rows={TEAM_STATISTICS}
        keyOf={({ team }) => team.id}
      />
      <SeasonPointsRule />
    </>
  );
}
