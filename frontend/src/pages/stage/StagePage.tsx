import { Link, Navigate, useParams } from "react-router";

import { type StageDetails, useEdition, useStage } from "../../api/races";
import { BackLink } from "../../components/BackLink";
import { Icon } from "../../components/Icon";
import { StageOverview } from "../../components/StageOverview";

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
          <BackLink to={`/races/${stage.data.edition_id}`}>
            {stage.data.edition_name} {stage.data.edition_year}
          </BackLink>
          <div className="mt-2 mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
            <h1 className="text-3xl font-semibold">Stage {stage.data.number}</h1>
            <OtherStages stage={stage.data} />
          </div>
        </>
      )}
      {/* Another stage is another page, so nothing typed for the last one may stay. */}
      <StageOverview key={stageId} stageId={stageId} />
    </>
  );
}

/** The stages before and after this one. */
function OtherStages({ stage }: { stage: StageDetails }) {
  // Asked only once, because these are only links. Nothing in them changes during a race.
  const edition = useEdition(String(stage.edition_id), false);
  const stages = edition.data?.stages ?? [];
  const previous = stages.find((other) => other.number === stage.number - 1);
  const next = stages.find((other) => other.number === stage.number + 1);

  return (
    <nav aria-label="Other stages" className="flex gap-6">
      {previous && (
        <Link to={`/stages/${previous.id}`} className="button-link">
          <Icon name="arrow-left" />
          Stage {previous.number}
        </Link>
      )}
      {next && (
        <Link to={`/stages/${next.id}`} className="button-link">
          Stage {next.number}
          <Icon name="arrow-right" />
        </Link>
      )}
    </nav>
  );
}
