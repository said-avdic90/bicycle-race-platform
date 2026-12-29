import { Link } from "react-router";

import type { EditionSummary, StageSummary } from "../api/races";
import { countStages, formatDate, formatDateRange, formatStage } from "../format";
import { StageState } from "./StageState";

export function EditionCard({ edition }: { edition: EditionSummary }) {
  return (
    <li className="relative rounded-lg border border-line bg-surface p-4 shadow-sm hover:border-control">
      <h3 className="text-lg font-semibold">
        {/* The link covers the whole card. */}
        <Link to={`/races/${edition.id}`} className="after:absolute after:inset-0">
          {edition.name} {edition.year}
        </Link>
      </h3>
      <p className="text-muted">{formatDateRange(edition.start_date, edition.end_date)}</p>
      <div className="mt-3 border-t border-line pt-3">
        {edition.next_stage ? (
          <NextStage edition={edition} stage={edition.next_stage} />
        ) : (
          <p className="text-muted">
            Finished, {edition.type === "one_day" ? "one-day race" : countStages(edition.stage_count)}
          </p>
        )}
      </div>
    </li>
  );
}

export function NextStage({ edition, stage }: { edition: EditionSummary; stage: StageSummary }) {
  const isOneDay = edition.type === "one_day";

  return (
    <dl>
      <dt className="text-muted">
        {stage.state === "scheduled" ? "Next" : <StageState state={stage.state} />}
      </dt>
      <dd>
        {isOneDay ? "One-day race" : `Stage ${stage.number} of ${edition.stage_count}`}
        {": "}
        {formatStage(stage)}
        {!isOneDay && <span className="block text-muted">{formatDate(stage.date)}</span>}
      </dd>
    </dl>
  );
}
