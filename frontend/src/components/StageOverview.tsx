import { type StageDetails, useStage } from "../api/races";
import { type Role, useSession } from "../api/session";
import { formatDate, formatStage } from "../format";
import { DecisionLog } from "./DecisionLog";
import { EventEditor } from "./EventEditor";
import { EventList } from "./EventList";
import { LiveStage } from "./LiveStage";
import { ErrorMessage, LoadingMessage } from "./Messages";
import { ResultDecision } from "./ResultDecision";
import { StageControl } from "./StageControl";
import { StageCourse } from "./StageCourse";
import { OfficialResult, ProvisionalResult, UnofficialTopTen } from "./StageResult";
import { StageState } from "./StageState";
import { WaypointPlan } from "./Waypoints";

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

  return (
    <>
      <p className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2">
        <StageState state={state} />
        {live && !live.clock.is_running && (
          <span className="badge bg-quiet text-muted">Paused</span>
        )}
        <span className="text-muted">
          {formatStage(stage)}
          {/* The page of a one-day race already has the date. */}
          {stage.edition_type === "multi_stage" && ` · ${formatDate(stage.date)}`}
        </span>
      </p>
      {isCommissaire && !hasFinished && <StageControl stage={stage} updatedAt={updatedAt} />}
      {!hasFinished && (
        <div className="card mb-6 overflow-hidden">
          <StageCourse
            stage={stage}
            waypoints={stage.waypoints}
            progress={live?.progress}
            updatedAt={updatedAt}
            background="light"
          />
        </div>
      )}
      {live && <LiveStage stage={stage} live={live} canEditEvents={isCommissaire} />}
      {isCommissaire && hasFinished && <ResultDecision stage={stage} />}
      {state === "provisional" &&
        (canReview ? (
          <ProvisionalResult stage={stage} canCorrect={isCommissaire} />
        ) : (
          <UnofficialTopTen stage={stage} updatedAt={updatedAt} />
        ))}
      {state === "official" && <OfficialResult stage={stage} updatedAt={updatedAt} />}
      {hasFinished && (
        <div className="mt-8">
          {isCommissaire && state === "provisional" ? (
            <EventEditor stage={stage} />
          ) : (
            <EventList events={stage.events} />
          )}
        </div>
      )}
      {!hasFinished && <WaypointPlan stage={stage} updatedAt={updatedAt} />}
      {canReview && hasFinished && <DecisionLog stage={stage} />}
    </>
  );
}
