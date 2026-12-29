import type { ReactNode } from "react";
import { Link } from "react-router";

import type { EditionSummary } from "../api/races";
import { formatDateRange } from "../format";

interface ProfileRaceProps {
  edition: EditionSummary;
  children: ReactNode;
}

/** One race on the profile of a rider or a team. */
export function ProfileRace({ edition, children }: ProfileRaceProps) {
  return (
    <li className="rounded-lg border border-slate-200 bg-white p-4">
      <h3 className="text-lg font-semibold">
        <Link to={`/races/${edition.id}`} className="profile-link">
          {edition.name} {edition.year}
        </Link>
      </h3>
      <p className="text-slate-600">{formatDateRange(edition.start_date, edition.end_date)}</p>
      <div className="mt-2">{children}</div>
    </li>
  );
}
