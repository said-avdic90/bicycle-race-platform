import { Link } from "react-router";

import type { EditionSummary, StageSummary } from "../api/races";
import { countStages, formatDate, formatDateRange, formatStage } from "../format";
import { StageState } from "./StageState";

export function EditionCard({ edition }: { edition: EditionSummary }) {
  return (
    <li className="relative rounded-lg border border-slate-200 bg-white p-4 shadow-sm hover:border-slate-400">
      <h3 className="text-lg font-semibold">
        {/* The link covers the whole card. */}
        <Link to={`/races/${edition.id}`} className="after:absolute after:inset-0">
          {edition.name} {edition.year}
        </Link>
      </h3>
      <p className="text-slate-600">{formatDateRange(edition.start_date, edition.end_date)}</p>
      <div className="mt-3 border-t border-slate-200 pt-3">
        {edition.next_stage ? (
          <NextStage edition={edition} stage={edition.next_stage} />
        ) : (
          <p className="text-slate-600">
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
      <dt className="text-slate-600">
        {stage.state === "scheduled" ? "Next" : <StageState state={stage.state} />}
      </dt>
      <dd>
        {isOneDay ? "One-day race" : `Stage ${stage.number} of ${edition.stage_count}`}
        {": "}
        {formatStage(stage)}
        {!isOneDay && <span className="block text-slate-600">{formatDate(stage.date)}</span>}
      </dd>
    </dl>
  );
}
