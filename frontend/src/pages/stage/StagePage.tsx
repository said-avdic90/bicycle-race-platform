import { Link, Navigate, useParams } from "react-router";

import { useStage } from "../../api/races";
import { StageOverview } from "../../components/StageOverview";
import { formatDate } from "../../format";

export function StagePage() {
  const { stageId = "" } = useParams();
  const stage = useStage(stageId);

  if (stage.data?.edition_type === "one_day") {
    return <Navigate to={`/races/${stage.data.edition_id}`} replace />;
  }
  return (
    <>
      {stage.data && (
        <>
          <p>
            <Link to={`/races/${stage.data.edition_id}`} className="underline underline-offset-4">
              {stage.data.edition_name} {stage.data.edition_year}
            </Link>
          </p>
          <h1 className="mt-2 text-3xl font-semibold">Stage {stage.data.number}</h1>
          <p className="mt-1 mb-6 text-slate-600">{formatDate(stage.data.date)}</p>
        </>
      )}
      <StageOverview stageId={stageId} />
    </>
  );
}
