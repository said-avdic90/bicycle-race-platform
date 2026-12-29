import type { ReactNode } from "react";
import { Link } from "react-router";

import type { EditionSummary } from "../../api/races";
import { NextStage } from "../../components/EditionCard";
import { formatDateRange } from "../../format";

/** The race in the middle of the panel, with what comes next in it. */
export function CurrentRace({
  edition,
  children,
}: {
  edition: EditionSummary;
  children: ReactNode;
}) {
  return (
    <section className="mt-6">
      <h2 className="text-xl font-semibold">
        <Link to={`/races/${edition.id}`} className="profile-link">
          {edition.name} {edition.year}
        </Link>
      </h2>
      <p className="mb-3 text-slate-600">
        {formatDateRange(edition.start_date, edition.end_date)}
      </p>
      {edition.next_stage && <NextStage edition={edition} stage={edition.next_stage} />}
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
