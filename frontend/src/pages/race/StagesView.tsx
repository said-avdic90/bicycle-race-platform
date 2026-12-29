import { Link } from "react-router";

import type { EditionDetails } from "../../api/races";
import { StageOverview } from "../../components/StageOverview";
import { formatDate, formatStage, STAGE_STATE_NAMES } from "../../format";
import { useCurrentEdition } from "./RacePage";

/** The stages of a tour. A one-day race shows its only stage at once. */
export function StagesView() {
  const { type, stages } = useCurrentEdition();
  const [onlyStage] = stages;

  if (type === "one_day" && onlyStage) {
    return <StageOverview stageId={String(onlyStage.id)} />;
  }
  return (
    <ol className="grid gap-3">
      {stages.map((stage) => (
        <StageItem key={stage.id} stage={stage} />
      ))}
    </ol>
  );
}

function StageItem({ stage }: { stage: EditionDetails["stages"][number] }) {
  return (
    <li className="relative grid gap-x-6 rounded-lg border border-slate-200 bg-white p-4 hover:border-slate-400 sm:grid-cols-2">
      <div>
        <h2 className="font-semibold">
          <Link to={`/stages/${stage.id}`} className="after:absolute after:inset-0">
            Stage {stage.number}
          </Link>
        </h2>
        <p>{formatStage(stage)}</p>
        <p className="text-slate-600">{formatDate(stage.date)}</p>
      </div>
      <p className="mt-2 sm:mt-0">
        {stage.winner ? (
          <>
            <span className="block text-slate-600">Winner</span>
            {stage.winner.rider_name}
            <span className="block text-sm text-slate-600">{stage.winner.team_name}</span>
          </>
        ) : (
          <span className={stage.state === "live" ? "font-semibold text-red-700" : "text-slate-600"}>
            {STAGE_STATE_NAMES[stage.state]}
          </span>
        )}
      </p>
    </li>
  );
}
