import { formatGap, formatTime } from "../../../format";
import { SeasonRiderLink } from "../SeasonLinks";
import type { Rider } from "../season/people";
import type { SeasonRace, SeasonStage } from "../season/season";

const TOP_COUNT = 10;

const TONES = [
  { upTo: 0, name: "With the winner", color: "bg-accent-soft text-ink" },
  { upTo: 30, name: "Up to 0:30", color: "bg-primary-soft text-ink" },
  { upTo: 120, name: "Up to 2:00", color: "bg-primary-line text-ink" },
  { upTo: Infinity, name: "More", color: "bg-primary text-on-primary" },
];

function gapOn(stage: SeasonStage, rider: Rider): number {
  return stage.finishers.find((one) => one.rider === rider)?.gapSeconds ?? 0;
}

/** On which stage every rider of the first ten lost the race, or won it. */
export function TimeLost({ race }: { race: SeasonRace }) {
  const [leader] = race.result;

  return (
    <section aria-labelledby="time-lost" className="mt-8">
      <h2 id="time-lost" className="text-xl font-semibold">
        Where the time was lost
      </h2>
      <p className="mt-0.5 mb-3 text-sm text-muted">
        Behind the winner of each stage. The last column is the general classification, with time
        bonuses.
      </p>
      <div className="card-rows overflow-x-auto">
        <table className="w-full">
          <caption className="sr-only">Time lost by the first ten on every stage</caption>
          <thead>
            <tr className="border-b border-line text-sm text-muted">
              <th scope="col" className="sticky left-0 z-1 bg-surface bg-clip-padding py-2 pl-4 text-left font-medium">
                Rider
              </th>
              {race.stages.map(({ number }) => (
                <th key={number} scope="col" className="px-1 py-2 font-medium whitespace-nowrap">
                  Stage {number}
                </th>
              ))}
              <th scope="col" className="py-2 pr-4 pl-2 text-right font-medium">
                General
              </th>
            </tr>
          </thead>
          <tbody>
            {race.result.slice(0, TOP_COUNT).map(({ rider, place, gapSeconds }) => (
              <tr key={rider.id} className="border-b border-line last:border-0">
                <th
                  scope="row"
                  className="sticky left-0 z-1 bg-surface bg-clip-padding py-1.5 pr-2 pl-4 text-left font-normal"
                >
                  <span className="mr-2 inline-block w-5 text-right text-muted tabular-nums">
                    {place}
                  </span>
                  <SeasonRiderLink rider={rider} />
                </th>
                {race.stages.map((stage) => {
                  const gap = gapOn(stage, rider);
                  return (
                    <td key={stage.number} className="p-1">
                      <span
                        className={`flex h-8 min-w-14 items-center justify-center rounded-md text-sm tabular-nums ${TONES.find(({ upTo }) => gap <= upTo)?.color}`}
                      >
                        {formatGap(gap)}
                      </span>
                    </td>
                  );
                })}
                <td className="py-1.5 pr-4 pl-2 text-right font-semibold whitespace-nowrap tabular-nums">
                  {rider === leader?.rider ? formatTime(race.seconds) : formatGap(gapSeconds)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
        {TONES.map(({ name, color }) => (
          <li key={name} className="flex items-center gap-1.5">
            <span className={`size-3.5 rounded-sm ring-1 ring-line ${color}`} />
            {name}
          </li>
        ))}
      </ul>
    </section>
  );
}
