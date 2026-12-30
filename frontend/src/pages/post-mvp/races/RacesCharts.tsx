import { formatGap, STAGE_TYPE_NAMES } from "../../../format";
import { BarList } from "../charts/BarList";
import { ChartCard } from "../charts/ChartCard";
import { KindMark } from "../charts/KindMark";
import { SeasonRaceLink } from "../SeasonLinks";
import type { StageType } from "../season/calendar";
import { RACE_STATISTICS } from "../season/raceStatistics";
import { RACES, type SeasonRace } from "../season/season";
import { sum } from "../season/seasonPoints";

const STAGE_TYPES: StageType[] = ["flat", "hilly", "mountain"];
const ROAD_COLORS: Record<StageType, string> = {
  flat: "bg-chart-flat",
  hilly: "bg-chart-hilly",
  mountain: "bg-chart-mountain",
};
const LONGEST_KM = Math.max(...RACE_STATISTICS.map(({ distanceKm }) => distanceKm));

export function MarginChart() {
  return (
    <ChartCard
      title="How close it was"
      text="From the winner to the second, in minutes and seconds."
      data={{
        titles: ["Race", "Winner", "To the second"],
        rows: RACE_STATISTICS.map(({ race, winner, marginSeconds }) => [
          race.name,
          winner.rider.name,
          formatGap(marginSeconds),
        ]),
      }}
    >
      <BarList
        highest={Math.max(...RACE_STATISTICS.map(({ marginSeconds }) => marginSeconds))}
        bars={RACE_STATISTICS.map(({ race, marginSeconds }) => ({
          id: race.id,
          name: <SeasonRaceLink race={race} />,
          value: marginSeconds,
          text: formatGap(marginSeconds),
        }))}
      />
    </ChartCard>
  );
}

function kilometresOf(race: SeasonRace, type: StageType): number {
  return sum(race.stages.filter((stage) => stage.type === type).map((stage) => stage.distance_km));
}

/** What kind of roads every race is made of. */
export function RoadChart() {
  return (
    <ChartCard
      title="On which roads"
      text="Kilometres of every race, by the kind of stage."
      data={{
        titles: ["Race", ...STAGE_TYPES.map((type) => STAGE_TYPE_NAMES[type])],
        rows: RACES.map((race) => [
          race.name,
          ...STAGE_TYPES.map((type) => kilometresOf(race, type) || "–"),
        ]),
      }}
    >
      <ul className="grid gap-3">
        {RACE_STATISTICS.map(({ race, distanceKm }) => (
          <li
            key={race.id}
            className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2.75rem] items-center gap-3 text-sm"
          >
            <span className="min-w-0">
              <SeasonRaceLink race={race} />
            </span>
            <span className="flex h-3.5 gap-0.5">
              {STAGE_TYPES.map((type) => {
                const kilometres = kilometresOf(race, type);
                return (
                  kilometres > 0 && (
                    <span
                      key={type}
                      title={`${STAGE_TYPE_NAMES[type]}: ${kilometres} km`}
                      className={`last:rounded-r-sm ${ROAD_COLORS[type]}`}
                      style={{ width: `${(kilometres / LONGEST_KM) * 100}%` }}
                    />
                  )
                );
              })}
            </span>
            <span className="text-right font-semibold tabular-nums">{Math.round(distanceKm)}</span>
          </li>
        ))}
      </ul>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        {STAGE_TYPES.map((type) => (
          <li key={type} className="flex items-center gap-2">
            <KindMark type={type} />
            {STAGE_TYPE_NAMES[type]}
          </li>
        ))}
      </ul>
    </ChartCard>
  );
}
