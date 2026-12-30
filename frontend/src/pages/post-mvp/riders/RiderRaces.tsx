import { formatDateRange, formatGap } from "../../../format";
import { PlaceBadge, PlaceKey } from "../PlaceBadge";
import { SeasonRaceLink } from "../SeasonLinks";
import { SortableTable, type TableColumn } from "../SortableTable";
import type { RiderRace } from "../season/riderStatistics";

const COLUMNS: TableColumn<RiderRace>[] = [
  {
    title: "Race",
    lowestFirst: true,
    sortValue: ({ race }) => race.start,
    cell: ({ race }) => (
      <>
        <SeasonRaceLink race={race} />
        <span className="block text-sm text-muted">{formatDateRange(race.start, race.end)}</span>
      </>
    ),
  },
  {
    title: "Result",
    lowestFirst: true,
    sortValue: ({ placing }) => placing?.place ?? Infinity,
    cell: ({ placing }) => <PlaceBadge place={placing?.place ?? null} />,
  },
  {
    title: "Gap",
    isNumber: true,
    lowestFirst: true,
    hidden: "on phones",
    sortValue: ({ placing }) => placing?.gapSeconds ?? Infinity,
    cell: ({ placing }) => (placing ? formatGap(placing.gapSeconds) : "–"),
  },
  {
    title: "Stage by stage",
    hidden: "on tablets",
    cell: ({ race, finishes }) =>
      race.type === "multi_stage" && (
        <ol className="flex gap-1">
          {finishes.map(({ stage, placing }) => (
            <li key={stage.number}>
              <span className="sr-only">Stage {stage.number}: </span>
              <PlaceBadge place={placing?.place ?? null} />
            </li>
          ))}
        </ol>
      ),
  },
  {
    title: "Points",
    isNumber: true,
    sortValue: ({ points }) => points,
    cell: ({ points }) => <span className="font-semibold">{points}</span>,
  },
];

export function RiderRaces({ races }: { races: RiderRace[] }) {
  return (
    <section aria-labelledby="results" className="mt-8">
      <h2 id="results" className="mb-3 text-xl font-semibold">
        Results
      </h2>
      <SortableTable
        caption="Results of the rider in every race"
        columns={COLUMNS}
        rows={races}
        keyOf={({ race }) => race.id}
      />
      <PlaceKey />
    </section>
  );
}
