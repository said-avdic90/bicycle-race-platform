import { formatGap, formatPlace } from "../../../format";
import { Jersey } from "../Jersey";
import { SeasonRiderLink, SeasonTeamLink } from "../SeasonLinks";
import type { Placing } from "../season/season";

/** The second stands on the left and the third on the right, like after a real race. */
const STEPS = [
  { order: "order-2", look: "h-20 bg-accent text-on-accent" },
  { order: "order-1", look: "h-14 bg-primary-line text-ink" },
  { order: "order-3", look: "h-11 bg-quiet text-ink" },
];

export function RacePodium({ placings }: { placings: Placing[] }) {
  return (
    <section aria-labelledby="podium" className="card flex flex-col overflow-hidden">
      <h2 id="podium" className="p-4 pb-0 text-lg font-semibold sm:p-5 sm:pb-0">
        Podium
      </h2>
      <ol className="mt-auto flex items-end gap-1 px-2 pt-4 sm:gap-2 sm:px-5">
        {placings.map(({ rider, place, gapSeconds }, index) => {
          const step = STEPS[index];
          return (
            <li
              key={rider.id}
              className={`flex min-w-0 flex-1 flex-col items-center text-center ${step?.order}`}
            >
              <Jersey team={rider.team.name} bib={rider.bib} size="size-16 sm:size-20" />
              <p className="mt-1 text-sm font-semibold sm:text-base">
                <SeasonRiderLink rider={rider} />
              </p>
              <p className="mb-2 text-xs text-muted sm:text-sm">
                <SeasonTeamLink team={rider.team} />
              </p>
              <p className={`flex w-full flex-col items-center justify-center rounded-t-lg ${step?.look}`}>
                <span className="font-semibold">{formatPlace(place)}</span>
                {place > 1 && <span className="text-xs tabular-nums">{formatGap(gapSeconds)}</span>}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
