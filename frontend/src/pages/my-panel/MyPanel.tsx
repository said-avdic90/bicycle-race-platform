import type { ReactNode } from "react";

import type { EditionSummary } from "../../api/races";
import { Picture, type PictureKind } from "../../components/Picture";
import { RaceLink } from "../../components/ProfileLinks";
import { RaceBanner, StageButton } from "../../components/RaceBanner";

interface PanelHeaderProps {
  title: string;
  picture: PictureKind;
  /** Whose panel it is. */
  children: ReactNode;
}

/** Lighter than on a profile, because the race under it is the main thing here. */
export function PanelHeader({ title, picture, children }: PanelHeaderProps) {
  return (
    <div className="flex items-center gap-4">
      <Picture kind={picture} size="size-16" />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 font-medium">{children}</p>
      </div>
    </div>
  );
}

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
