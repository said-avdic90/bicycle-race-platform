import { formatGap, formatPlace, STAGE_TYPE_NAMES } from "../../../format";
import { ChartCard } from "../charts/ChartCard";
import { KindMark } from "../charts/KindMark";
import { Tooltip } from "../charts/Tooltip";
import { columnMiddle, useColumn } from "../charts/useColumn";
import type { StageType } from "../season/calendar";
import type { RiderStatistics, StageFinish } from "../season/riderStatistics";
import { RACES } from "../season/season";
import { sum } from "../season/seasonPoints";

const ALL_STAGES = RACES.flatMap((race) => race.stages.map((stage) => ({ race, stage })));
const LAST_PLACE = Math.max(...RACES.map(({ starters }) => starters.length));
const PLACE_TICKS = [1, 10, 20, 30, 40];
const STAGE_TYPES: StageType[] = ["flat", "hilly", "mountain"];

function topOf(place: number): number {
  return ((place - 1) / (LAST_PLACE - 1)) * 100;
}

function describePlace({ placing }: StageFinish): string {
  return placing ? `${formatPlace(placing.place)}, ${formatGap(placing.gapSeconds)}` : "Did not finish";
}

function nameOf({ race, stage }: Pick<StageFinish, "race" | "stage">): string {
  return race.type === "one_day" ? race.name : `${race.name}, stage ${stage.number}`;
}

/** Where the rider finished on every stage of the season. */
export function SeasonPlaces({ statistics: { finishes } }: { statistics: RiderStatistics }) {
  const { column, events } = useColumn(ALL_STAGES.length);
  const marks = ALL_STAGES.map(({ stage }) => finishes.find((one) => one.stage === stage));
  const read = column === null ? undefined : ALL_STAGES[column];
  const readMark = column === null ? undefined : marks[column];

  return (
    <ChartCard
      className="lg:col-span-2"
      title="Every finish of the season"
      text="The place on every stage. A gap is a race without this rider."
      data={{
        titles: ["Stage", "Kind", "Place and gap"],
        rows: finishes.map((one) => [
          nameOf(one),
          STAGE_TYPE_NAMES[one.stage.type],
          describePlace(one),
        ]),
      }}
    >
      <ul className="mb-5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        {STAGE_TYPES.map((type) => (
          <li key={type} className="flex items-center gap-2">
            <KindMark type={type} />
            {STAGE_TYPE_NAMES[type]}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span className="h-3.5 w-5 rounded-sm bg-accent-soft ring-1 ring-line" />
          First ten
        </li>
      </ul>
      <div className="flex">
        <div aria-hidden="true" className="relative mr-3 w-7 text-right text-xs text-muted">
          {PLACE_TICKS.map((place) => (
            <span
              key={place}
              className="absolute right-0 -translate-y-1/2"
              style={{ top: `${topOf(place)}%` }}
            >
              {formatPlace(place)}
            </span>
          ))}
        </div>
        <div
          role="group"
          aria-label="Places in the season. The arrow keys move between the stages."
          className="relative h-64 flex-1"
          {...events}
        >
          <span
            className="absolute inset-x-0 -top-2 rounded-t-lg bg-accent-soft"
            style={{ height: `calc(${topOf(10.5)}% + 0.5rem)` }}
          />
          {PLACE_TICKS.map((place) => (
            <span
              key={place}
              className="absolute inset-x-0 border-t border-line"
              style={{ top: `${topOf(place)}%` }}
            />
          ))}
          {RACES.slice(1).map(({ id }, index) => (
            <span
              key={id}
              className="absolute -top-2 bottom-0 border-l border-line"
              style={{ left: `${startOf(index + 1)}%` }}
            />
          ))}
          {column !== null && (
            <span
              className="absolute inset-y-0 w-px bg-control"
              style={{ left: `${columnMiddle(column, ALL_STAGES.length)}%` }}
            />
          )}
          {marks.map(
            (mark, index) =>
              mark && (
                <span
                  key={index}
                  className="absolute -translate-1/2"
                  style={{
                    left: `${columnMiddle(index, ALL_STAGES.length)}%`,
                    top: `${topOf(mark.placing?.place ?? LAST_PLACE)}%`,
                  }}
                >
                  {mark.placing ? (
                    <KindMark type={mark.stage.type} size="size-3 sm:size-4" />
                  ) : (
                    <span className="rounded-sm bg-surface px-0.5 text-xs text-muted">DNF</span>
                  )}
                </span>
              ),
          )}
          {column !== null && read && (
            <Tooltip
              left={columnMiddle(column, ALL_STAGES.length)}
              top={topOf(readMark?.placing?.place ?? LAST_PLACE / 2)}
            >
              <p className="font-semibold">{readMark ? describePlace(readMark) : "Did not ride"}</p>
              <p>{nameOf(read)}</p>
              <p className="text-white/80">
                {STAGE_TYPE_NAMES[read.stage.type]}, {read.stage.distance_km} km
              </p>
            </Tooltip>
          )}
        </div>
      </div>
      <div aria-hidden="true" className="mt-2 ml-10 flex text-xs text-muted">
        {RACES.map(({ id, shortName, type, stages }, index) => (
          <span
            key={id}
            // In two rows, because a one-day race is narrower than its name. A phone has no room
            // for them at all.
            className={`flex w-0 justify-center whitespace-nowrap ${index % 2 === 1 ? "sm:mt-4" : ""} ${type === "one_day" ? "max-sm:invisible" : ""}`}
            style={{ flexGrow: stages.length }}
          >
            {shortName}
          </span>
        ))}
      </div>
    </ChartCard>
  );
}

/** Where a race starts on the chart, in percent. */
function startOf(raceIndex: number): number {
  const before = sum(RACES.slice(0, raceIndex).map(({ stages }) => stages.length));
  return (before / ALL_STAGES.length) * 100;
}
