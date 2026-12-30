import type { ReactNode } from "react";

import type { EditionSummary } from "../../api/races";
import { RaceLink } from "../../components/ProfileLinks";
import { RaceBanner, StageButton } from "../../components/RaceBanner";

interface CurrentRaceProps {
  edition: EditionSummary;
  children: ReactNode;
}

/** The race in the middle of the panel, with what comes next in it. */
export function CurrentRace({ edition, children }: CurrentRaceProps) {
  return (
    <section aria-label={edition.name} className="mt-6">
      <RaceBanner
        edition={edition}
        title={<RaceLink edition={edition} />}
        action={<StageButton edition={edition} />}
      />
      {children}
    </section>
  );
}

export function OtherRaces({ children }: { children: ReactNode[] }) {
  return (
    children.length > 0 && (
      <section className="mt-8">
        <h2 className="mb-3 text-xl font-semibold">Other races</h2>
        <ul className="grid gap-4 sm:grid-cols-2">{children}</ul>
      </section>
    )
  );
}
