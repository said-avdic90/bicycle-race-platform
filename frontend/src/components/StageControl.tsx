import type { ReactNode } from "react";

import type { LiveDetails, StageDetails } from "../api/races";
import { useSession } from "../api/session";
import { type Speed, useChangeClock, useStartStage } from "../api/stageControl";

const SPEEDS: Speed[] = [1, 10, 30, 60];

/** What a commissaire can do with the stage now. The server checks the role again. */
export function StageControl({ stage }: { stage: StageDetails }) {
  const session = useSession();

  if (session.data?.account?.role !== "commissaire") {
    return null;
  }
  if (stage.state === "scheduled") {
    return <StartControl stage={stage} />;
  }
  return stage.live && <ClockControl stage={stage} clock={stage.live.clock} />;
}

function StartControl({ stage }: { stage: StageDetails }) {
  const start = useStartStage(stage.id);

  return (
    <ControlPanel error={start.error}>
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
    </ControlPanel>
  );
}

function ClockControl({ stage, clock }: { stage: StageDetails; clock: LiveDetails["clock"] }) {
  const changeClock = useChangeClock(stage.id);
  const change = (changed: Partial<LiveDetails["clock"]>) =>
    changeClock.mutate({ ...clock, ...changed, version: stage.version });

  return (
    <ControlPanel error={changeClock.error}>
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
            className="button-secondary aria-pressed:border-slate-900 aria-pressed:bg-slate-900 aria-pressed:text-white"
            onClick={() => change({ speed })}
          >
            ×{speed}
          </button>
        ))}
      </fieldset>
    </ControlPanel>
  );
}

function ControlPanel({ error, children }: { error: Error | null; children: ReactNode }) {
  return (
    <section
      aria-label="Stage control"
      className="mb-6 rounded-lg border border-blue-300 bg-blue-50 p-4"
    >
      <h2 className="mb-3 font-semibold">Stage control</h2>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">{children}</div>
      {error && (
        <p role="alert" className="mt-3 text-red-900">
          {error.message}
        </p>
      )}
    </section>
  );
}
