import { type StageDetails, useStage } from "../api/races";
import { type Role, useSession } from "../api/session";
import { formatStage } from "../format";
import { DecisionLog } from "./DecisionLog";
import { EventEditor } from "./EventEditor";
import { EventList } from "./EventList";
import { LiveProgress, LiveStage } from "./LiveStage";
import { ErrorMessage, LoadingMessage } from "./Messages";
import { ResultDecision } from "./ResultDecision";
import { StageControl } from "./StageControl";
import { OfficialResult, ProvisionalResult, UnofficialTopTen } from "./StageResult";
import { StageState } from "./StageState";
import { Waypoints } from "./Waypoints";

export function StageOverview({ stageId }: { stageId: string }) {
  const stage = useStage(stageId);
  const session = useSession();

  if (stage.isPending) {
    return <LoadingMessage>Loading the stage…</LoadingMessage>;
  }
  if (stage.isLoadingError) {
    return <ErrorMessage error={stage.error} />;
  }
  return (
    <LoadedStage
      stage={stage.data}
      role={session.data?.account?.role}
      updatedAt={stage.dataUpdatedAt}
    />
  );
}

interface LoadedStageProps {
  stage: StageDetails;
  role: Role | undefined;
  updatedAt: number;
}

/** The parts depend on the role. The server checks it again. */
function LoadedStage({ stage, role, updatedAt }: LoadedStageProps) {
  const { state, live } = stage;
  const isCommissaire = role === "commissaire";
  const canReview = isCommissaire || role === "media";
  const hasFinished = state === "provisional" || state === "official";
  const canEditEvents = isCommissaire && (state === "live" || state === "provisional");

  return (
    <>
      <p className="mb-6 flex flex-wrap justify-between gap-x-4">
        {formatStage(stage)}
        <StageState state={state} />
      </p>
      {live && <LiveProgress stage={stage} live={live} updatedAt={updatedAt} />}
      {isCommissaire && !hasFinished && <StageControl stage={stage} />}
      {isCommissaire && hasFinished && <ResultDecision stage={stage} />}
      {canEditEvents && <EventEditor stage={stage} />}
      {live && <LiveStage stage={stage} live={live} />}
      {state === "provisional" &&
        (canReview ? (
          <ProvisionalResult stage={stage} canCorrect={isCommissaire} />
        ) : (
          <UnofficialTopTen stage={stage} />
        ))}
      {state === "official" && <OfficialResult stage={stage} />}
      {state !== "scheduled" && !canEditEvents && <EventList events={stage.events} />}
      {!hasFinished && <Waypoints stage={stage} waypoints={stage.waypoints} />}
      {canReview && hasFinished && <DecisionLog stage={stage} />}
    </>
  );
}
