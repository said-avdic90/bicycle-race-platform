import { formatDateRange, formatPlace } from "../../../format";
import { PlaceBadge } from "../PlaceBadge";
import { SeasonRaceLink, SeasonRiderLink } from "../SeasonLinks";
import { SortableTable, type TableColumn } from "../SortableTable";
import type { TeamRace } from "../season/teamStatistics";

const COLUMNS: TableColumn<TeamRace>[] = [
  {
    title: "Race",
    sortValue: ({ race }) => race.start,
    lowestFirst: true,
    cell: ({ race }) => (
      <>
        <SeasonRaceLink race={race} />
        <span className="block text-sm text-muted">{formatDateRange(race.start, race.end)}</span>
      </>
    ),
  },
  {
    title: "Best rider",
    sortValue: ({ best }) => best?.place ?? Infinity,
    lowestFirst: true,
    cell: ({ best }) =>
      best && (
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <PlaceBadge place={best.place} />
          <SeasonRiderLink rider={best.rider} />
        </span>
      ),
  },
  {
    title: "Team classification",
    hidden: "on phones",
    isNumber: true,
    lowestFirst: true,
    sortValue: ({ placing }) => placing?.place ?? Infinity,
    cell: ({ placing }) => (placing ? formatPlace(placing.place) : "–"),
  },
  {
    title: "Stage wins",
    hidden: "on phones",
    isNumber: true,
    sortValue: ({ stageWins }) => stageWins,
    cell: ({ stageWins }) => stageWins,
  },
  {
    title: "Points",
    isNumber: true,
    sortValue: ({ points }) => points,
    cell: ({ points }) => <span className="font-semibold">{points}</span>,
  },
];

export function TeamRaces({ races }: { races: TeamRace[] }) {
  return (
    <section aria-labelledby="results" className="mt-8">
      <h2 id="results" className="mb-3 text-xl font-semibold">
        Results
      </h2>
      <SortableTable
        caption="Results of the team in every race"
        columns={COLUMNS}
        rows={races}
        keyOf={({ race }) => race.id}
      />
    </section>
  );
}
