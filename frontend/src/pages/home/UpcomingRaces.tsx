import { Link } from "react-router";

import type { EditionSummary } from "../../api/races";
import { EmptyMessage } from "../../components/Messages";
import {
  countStages,
  formatDateRange,
  formatDay,
  formatShortMonth,
  formatStageOf,
} from "../../format";

export function UpcomingRaces({ editions }: { editions: EditionSummary[] }) {
  return (
    <section aria-label="Upcoming">
      <h2 className="mb-3 text-xl font-semibold">Upcoming</h2>
      {editions.length === 0 ? (
        <EmptyMessage>No races are planned yet.</EmptyMessage>
      ) : (
        <ul className="card-rows">
          {editions.map((edition) => (
            <UpcomingRace key={edition.id} edition={edition} />
          ))}
        </ul>
      )}
    </section>
  );
}

function UpcomingRace({ edition }: { edition: EditionSummary }) {
  const { start_date: start, end_date: end, next_stage: firstStage } = edition;

  return (
    <li className="relative flex items-center gap-4 border-b border-line p-4 last:border-0 hover:bg-page">
      {/* The full date is in the text. */}
      <p
        aria-hidden="true"
        className="w-14 rounded-lg bg-primary-soft py-1.5 text-center leading-tight text-primary"
      >
        <span className="block text-xs">{formatShortMonth(start)}</span>
        <span className="block text-xl font-semibold">{formatDay(start)}</span>
      </p>
      <div>
        <h3 className="font-semibold">
          {/* The link covers the whole row. */}
          <Link to={`/races/${edition.id}`} className="after:absolute after:inset-0">
            {edition.name} {edition.year}
          </Link>
        </h3>
        <p className="text-sm text-muted">{formatDateRange(start, end)}</p>
        <p className="text-sm text-muted">
          {edition.type === "one_day" && firstStage
            ? formatStageOf(edition, firstStage)
            : countStages(edition.stage_count)}
        </p>
      </div>
    </li>
  );
}
