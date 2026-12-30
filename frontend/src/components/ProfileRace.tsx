import type { ReactNode } from "react";
import { Link } from "react-router";

import type { EditionSummary } from "../api/races";
import { formatDateRange, formatPlace } from "../format";

interface ProfileRaceProps {
  edition: EditionSummary;
  /** In the whole race. */
  place: number | null;
  /** What the place is in, or why there is none. */
  explanation: ReactNode;
  children?: ReactNode;
}

/** One race on the profile of a rider or a team. */
export function ProfileRace({ edition, place, explanation, children }: ProfileRaceProps) {
  return (
    <li className="card p-4 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold">
            <Link to={`/races/${edition.id}`} className="profile-link">
              {edition.name} {edition.year}
            </Link>
          </h3>
          <p className="text-sm text-muted">
            {formatDateRange(edition.start_date, edition.end_date)}
          </p>
          <div className="mt-1 text-sm">{explanation}</div>
        </div>
        {place !== null && <p className="text-3xl font-semibold">{formatPlace(place)}</p>}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </li>
  );
}
