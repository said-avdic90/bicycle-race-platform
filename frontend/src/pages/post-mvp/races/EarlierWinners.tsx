import { formatGap } from "../../../format";
import { Jersey } from "../Jersey";
import { SeasonRiderLink } from "../SeasonLinks";
import type { SeasonRace } from "../season/season";

export function EarlierWinners({ race }: { race: SeasonRace }) {
  return (
    <section aria-labelledby="earlier" className="card p-4 sm:p-5">
      <h2 id="earlier" className="text-lg font-semibold">
        Earlier winners
      </h2>
      <ol className="mt-2 divide-y divide-line">
        {race.earlierWinners.toReversed().map(({ year, rider, marginSeconds }) => (
          <li key={year} className="flex items-center gap-3 py-2">
            <span className="w-10 text-sm text-muted tabular-nums">{year}</span>
            <Jersey team={rider.team.name} bib={rider.bib} size="size-9" />
            <span className="min-w-0 flex-1">
              <SeasonRiderLink rider={rider} />
            </span>
            <span className="text-right text-sm text-muted">
              {marginSeconds === 0 ? "In a sprint" : formatGap(marginSeconds)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
