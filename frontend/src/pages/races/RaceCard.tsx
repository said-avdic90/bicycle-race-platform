import { Link } from "react-router";

import type { ListedEdition } from "../../api/races";
import { DateTile } from "../../components/DateTile";
import { SmallStageProfile } from "../../components/StageProfile";
import { countStages, formatDateRange, formatStage } from "../../format";
import { RaceLeader } from "./RaceLeader";

/** An upcoming or a finished race, with the profile of all its stages. */
export function RaceCard({ edition }: { edition: ListedEdition }) {
  const { start_date: start, end_date: end, leader, stages } = edition;
  const isFinished = edition.status === "finished";

  return (
    <li className="card relative overflow-hidden transition hover:border-control hover:shadow-md sm:grid sm:grid-cols-2">
      <div className="flex gap-4 p-4 sm:p-5">
        <DateTile date={start} />
        <div>
          <h3 className="text-xl font-semibold tracking-tight">
            {/* The link covers the whole card. */}
            <Link to={`/races/${edition.id}`} className="after:absolute after:inset-0">
              {edition.name} {edition.year}
            </Link>
          </h3>
          <p className="text-muted">{formatDateRange(start, end)}</p>
          <p className="text-muted">
            {edition.type === "one_day"
              ? ["One-day race", ...stages.map(formatStage)].join(" · ")
              : countStages(edition.stage_count)}
          </p>
          {isFinished && leader && (
            // Above the link of the card, because the rider has a link of their own.
            <div className="relative z-10 mt-4 w-fit">
              <RaceLeader leader={leader} text="Won by" mutedText="text-muted" />
            </div>
          )}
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
              color={isFinished ? "fill-primary" : "fill-primary-line"}
              height="h-12 sm:h-24"
            />
          </div>
        ))}
      </div>
    </li>
  );
}
