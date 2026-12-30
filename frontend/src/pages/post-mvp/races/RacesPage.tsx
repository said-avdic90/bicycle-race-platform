import { DateTile } from "../../../components/DateTile";
import { SmallStageProfile } from "../../../components/StageProfile";
import { countStages, formatDateRange, formatGap, RACE_TYPE_NAMES } from "../../../format";
import { Jersey } from "../Jersey";
import { formatCount } from "../numbers";
import { SeasonRaceLink, SeasonRiderLink } from "../SeasonLinks";
import { SketchHeader } from "../SketchHeader";
import { SortableTable, type TableColumn } from "../SortableTable";
import { SEASON } from "../season/calendar";
import { RACE_STATISTICS, type RaceStatistics } from "../season/raceStatistics";
import type { SeasonStage } from "../season/season";
import { sum } from "../season/seasonPoints";
import { MarginChart, RoadChart } from "./RacesCharts";

const COLUMNS: TableColumn<RaceStatistics>[] = [
  {
    title: "Race",
    lowestFirst: true,
    sortValue: ({ race }) => race.start,
    cell: ({ race }) => (
      <>
        <span className="font-medium">
          <SeasonRaceLink race={race} />
        </span>
        <span className="block text-sm text-muted">{formatDateRange(race.start, race.end)}</span>
      </>
    ),
  },
  {
    title: "Winner",
    hidden: "on phones",
    lowestFirst: true,
    sortValue: ({ winner }) => winner.rider.name,
    cell: ({ winner }) => <SeasonRiderLink rider={winner.rider} />,
  },
  {
    title: "Kilometres",
    isNumber: true,
    hidden: "on phones",
    sortValue: ({ distanceKm }) => distanceKm,
    cell: ({ distanceKm }) => distanceKm,
  },
  {
    title: "Climbs",
    isNumber: true,
    hidden: "on phones",
    sortValue: ({ climbCount }) => climbCount,
    cell: ({ climbCount }) => climbCount,
  },
  {
    title: "Finished",
    isNumber: true,
    hidden: "on tablets",
    sortValue: ({ finishedShare }) => finishedShare,
    cell: ({ race }) => `${race.result.length} of ${race.starters.length}`,
  },
  {
    title: "Winner’s speed",
    isNumber: true,
    sortValue: ({ averageSpeed }) => averageSpeed,
    cell: ({ averageSpeed }) => `${averageSpeed.toFixed(1)} km/h`,
  },
];

/** A sketch: the calendar of a made-up season, with the winners and the races next to each other. */
export function RacesPage() {
  return (
    <>
      <SketchHeader
        back={{ to: "/post-mvp", title: "Post-MVP" }}
        title="Races"
        text={`All races of ${SEASON}: who won, how close it was, and on which roads.`}
        note="A sketch with a made-up season."
        facts={[
          { title: "Races", value: String(RACE_STATISTICS.length) },
          { title: "Stages", value: String(sum(RACE_STATISTICS.map(({ race }) => race.stages.length))) },
          {
            title: "Kilometres",
            value: formatCount(Math.round(sum(RACE_STATISTICS.map((one) => one.distanceKm)))),
          },
        ]}
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {RACE_STATISTICS.map((statistics) => (
          <RaceCard key={statistics.race.id} statistics={statistics} />
        ))}
      </ul>
      <div className="mt-8 grid gap-4 lg:grid-cols-2">
        <MarginChart />
        <RoadChart />
      </div>
      <h2 className="mt-8 mb-3 text-xl font-semibold">Races next to each other</h2>
      <SortableTable
        caption="All races of the season"
        columns={COLUMNS}
        rows={RACE_STATISTICS}
        keyOf={({ race }) => race.id}
      />
    </>
  );
}

function RaceCard({ statistics }: { statistics: RaceStatistics }) {
  const { race, winner, distanceKm, marginSeconds } = statistics;
  const hardest = hardestOf(race.stages);

  return (
    <li className="card relative flex flex-col overflow-hidden transition hover:border-control hover:shadow-md">
      <div className="flex items-center gap-3 p-4">
        <DateTile date={race.start} />
        <div className="min-w-0">
          <h2 className="font-semibold">
            {/* The race covers the whole card, except for the name of the winner. */}
            <span className="[&>a]:static [&>a]:after:absolute [&>a]:after:inset-0">
              <SeasonRaceLink race={race} />
            </span>
          </h2>
          <p className="text-sm text-muted">
            {race.type === "one_day" ? RACE_TYPE_NAMES.one_day : countStages(race.stages.length)} ·{" "}
            {distanceKm} km
          </p>
        </div>
      </div>
      {hardest && (
        <div className="mt-auto">
          <SmallStageProfile
            stage={hardest}
            waypoints={hardest.waypoints}
            color="fill-primary-line"
            height="h-14"
          />
        </div>
      )}
      <div className="flex items-center gap-3 border-t border-line p-4">
        <Jersey team={winner.rider.team.name} bib={winner.rider.bib} size="size-11" />
        <p className="min-w-0 text-sm">
          <span className="text-muted">Winner</span>
          <span className="block text-base font-medium">
            <SeasonRiderLink rider={winner.rider} />
          </span>
          <span className="text-muted">
            {marginSeconds === 0 ? "In a sprint" : `${formatGap(marginSeconds)} to the second`}
          </span>
        </p>
      </div>
    </li>
  );
}

/** The stage with the most difficult climbs says the most about a race. */
function hardestOf(stages: SeasonStage[]): SeasonStage | undefined {
  const difficulty = (stage: SeasonStage) =>
    sum(stage.waypoints.map(({ category }) => (category ? 4 - category : 0)));
  return stages.toSorted((a, b) => difficulty(b) - difficulty(a)).at(0);
}
