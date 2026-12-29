import type { EditionSummary, StageSummary } from "../../api/home";
import { formatDate, formatDateRange, formatStage } from "../../format";

const STAGE_STATE_NAMES: Record<StageSummary["state"], string> = {
  scheduled: "Next",
  live: "Live now",
  provisional: "Finished, result not official yet",
  official: "Official",
};

export function EditionCard({ edition }: { edition: EditionSummary }) {
  const stage = edition.next_stage;
  const isOneDay = edition.type === "one_day";

  return (
    <li className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="text-lg font-semibold">
        {edition.name} {edition.year}
      </h3>
      <p className="text-slate-600">{formatDateRange(edition.start_date, edition.end_date)}</p>
      <dl className="mt-3 border-t border-slate-200 pt-3">
        <dt className={stage.state === "live" ? "font-semibold text-red-700" : "text-slate-600"}>
          {STAGE_STATE_NAMES[stage.state]}
        </dt>
        <dd>
          {isOneDay ? "One-day race" : `Stage ${stage.number} of ${edition.stage_count}`}
          {": "}
          {formatStage(stage)}
          {!isOneDay && <span className="block text-slate-600">{formatDate(stage.date)}</span>}
        </dd>
      </dl>
    </li>
  );
}
