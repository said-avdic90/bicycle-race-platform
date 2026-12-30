import type { ReactNode } from "react";
import { Link } from "react-router";

import type { EditionSummary, StageSummary } from "../api/races";
import { formatDate, formatDateRange, formatStageOf } from "../format";
import { StageState } from "./StageState";

interface RaceBannerProps {
  edition: EditionSummary;
  title: ReactNode;
  /** One sentence under the title. */
  note?: ReactNode;
  action: ReactNode;
  /** Goes up to the edge of the banner. */
  children?: ReactNode;
}

/** The race that matters now, with its stage that is next, live or waiting to be official. */
export function RaceBanner({ edition, title, note, action, children }: RaceBannerProps) {
  const stage = edition.next_stage;

  return (
    <div className="overflow-hidden rounded-2xl bg-header text-white">
      <div className={`p-5 sm:px-6 ${children ? "pb-0" : ""}`}>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {stage ? (
            <StageState state={stage.state} />
          ) : (
            <span className="badge bg-success-soft text-success">Finished</span>
          )}
          <span className="text-white/75">
            {stage
              ? `${formatStageOf(edition, stage)} · ${formatDate(stage.date)}`
              : formatDateRange(edition.start_date, edition.end_date)}
          </span>
        </p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>
            {note && <p className="mt-1 text-white/75">{note}</p>}
          </div>
          {action}
        </div>
      </div>
      {children}
    </div>
  );
}

const BUTTON_TEXTS: Record<StageSummary["state"], string> = {
  scheduled: "See the stage",
  live: "Follow live",
  provisional: "See the result",
  official: "See the result",
};

/** To the stage of the moment, or to the race when all of it is over. */
export function StageButton({ edition }: { edition: EditionSummary }) {
  const stage = edition.next_stage;

  return (
    <Link
      to={stage ? `/stages/${stage.id}` : `/races/${edition.id}`}
      className="button-accent"
    >
      {BUTTON_TEXTS[stage?.state ?? "official"]}
    </Link>
  );
}

/** The name of the race, as a link to its page. */
export function RaceTitle({ edition }: { edition: EditionSummary }) {
  return (
    <Link to={`/races/${edition.id}`} className="hover:underline">
      {edition.name} {edition.year}
    </Link>
  );
}
