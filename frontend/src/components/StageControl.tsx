import type { LiveDetails, StageDetails } from "../api/races";
import { type Speed, useChangeClock, useStartStage } from "../api/stageControl";
import { ControlPanel } from "./ControlPanel";

const SPEEDS: Speed[] = [1, 10, 30, 60];

/** How a commissaire starts a stage and runs its clock. */
export function StageControl({ stage }: { stage: StageDetails }) {
  if (stage.state === "scheduled") {
    return <StartControl stage={stage} />;
  }
  return stage.live && <ClockControl stage={stage} clock={stage.live.clock} />;
}

function StartControl({ stage }: { stage: StageDetails }) {
  const start = useStartStage(stage.id);

  return (
    <ControlPanel title="Stage control">
      {stage.start_problem ? (
        <p>This stage cannot start yet. {stage.start_problem}</p>
      ) : (
        <button
          type="button"
          className="button-primary"
          disabled={start.isPending}
          onClick={() => start.mutate(undefined)}
        >
          Start the stage
        </button>
      )}
      <Problem error={start.error} />
    </ControlPanel>
  );
}

function ClockControl({ stage, clock }: { stage: StageDetails; clock: LiveDetails["clock"] }) {
  const changeClock = useChangeClock(stage.id);
  const change = (changed: Partial<LiveDetails["clock"]>) =>
    changeClock.mutate({ ...clock, ...changed, version: stage.version });

  return (
    <ControlPanel title="Stage control">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="button"
          className="button-secondary"
          disabled={changeClock.isPending}
          onClick={() => change({ is_running: !clock.is_running })}
        >
          {clock.is_running ? "Pause" : "Continue"}
        </button>
        <fieldset className="flex flex-wrap items-center gap-2" disabled={changeClock.isPending}>
          <legend className="sr-only">Speed</legend>
          <span aria-hidden="true">Speed</span>
          {SPEEDS.map((speed) => (
            <button
              key={speed}
              type="button"
              aria-pressed={speed === clock.speed}
              className="button-choice"
              onClick={() => change({ speed })}
            >
              ×{speed}
            </button>
          ))}
        </fieldset>
      </div>
      <Problem error={changeClock.error} />
    </ControlPanel>
  );
}

function Problem({ error }: { error: Error | null }) {
  return (
    error && (
      <p role="alert" className="mt-3 text-red-900">
        {error.message}
      </p>
    )
  );
}
