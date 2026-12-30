import type { ReactNode } from "react";
import { Link } from "react-router";

import type { EditionOutline } from "../api/races";
import type { OwnEdition } from "../api/raceSetup";
import { countStages, formatDateRange, formatStage, RACE_TYPE_NAMES } from "../format";
import { DateTile } from "./DateTile";
import { SmallStageProfile } from "./StageProfile";

interface RaceCardProps {
  /** A draft may still be without stages, and then without dates. */
  edition: EditionOutline | OwnEdition;
  /** The page that the whole card opens. */
  to: string;
  /** The profiles of a race that has started are darker. */
  hasStarted: boolean;
  /** What else there is to say about the race. */
  children?: ReactNode;
}

/** One race in a list, with the profile of all its stages. */
export function RaceCard({ edition, to, hasStarted, children }: RaceCardProps) {
  const { start_date: start, end_date: end, stages } = edition;

  return (
    <li className="card relative overflow-hidden transition hover:border-control hover:shadow-md sm:grid sm:grid-cols-2">
      <div className="flex gap-4 p-4 sm:p-5">
        <DateTile date={start} />
        <div>
          <h3 className="text-xl font-semibold tracking-tight">
            {/* The link covers the whole card. */}
            <Link to={to} className="after:absolute after:inset-0">
              {edition.name} {edition.year}
            </Link>
          </h3>
          <p className="text-muted">{start && end ? formatDateRange(start, end) : "No dates yet"}</p>
          <p className="text-muted">{describeStages(edition)}</p>
          {children}
        </div>
      </div>
      {/* On a wide card it fades out towards the text. A click goes through to the link. */}
      <div
        aria-hidden="true"
        className="pointer-events-none flex items-end gap-0.5 sm:mask-l-from-60% sm:pt-6"
      >
        {stages.map((stage) => (
          <div key={stage.id} className="grow">
            <SmallStageProfile
              stage={stage}
              waypoints={stage.waypoints}
              color={hasStarted ? "fill-primary" : "fill-primary-line"}
              height="h-12 sm:h-24"
            />
          </div>
        ))}
      </div>
    </li>
  );
}

function describeStages({ type, stages }: RaceCardProps["edition"]): string {
  if (type === "multi_stage" && stages.length > 0) {
    return countStages(stages.length);
  }
  const contents = stages.length === 0 ? ["No stages yet"] : stages.map(formatStage);
  return [`${RACE_TYPE_NAMES[type]} race`, ...contents].join(" · ");
}
