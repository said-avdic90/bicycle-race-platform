import type { ReactNode } from "react";

import type { LiveDetails, StageDetails } from "../api/races";
import { type Speed, useChangeClock, useStartStage } from "../api/stageControl";
import { formatProgress } from "../format";
import { Icon } from "./Icon";
import { kilometreNow } from "./kilometreNow";
import { useSecondsSince } from "./useSecondsSince";

const SPEEDS: Speed[] = [1, 10, 30, 60];

interface StageControlProps {
  stage: StageDetails;
  updatedAt: number;
}

/** How a commissaire starts a stage and runs its clock. */
export function StageControl({ stage, updatedAt }: StageControlProps) {
  if (stage.state === "scheduled") {
    return <StartControl stage={stage} />;
  }
  return stage.live && <ClockControl stage={stage} live={stage.live} updatedAt={updatedAt} />;
}

function StartControl({ stage }: { stage: StageDetails }) {
  const start = useStartStage(stage.id);

  return (
    <ControlBar error={start.error}>
      {stage.start_problem ? (
        <p>This stage cannot start yet. {stage.start_problem}</p>
      ) : (
        <>
          <p>The stage is ready to start.</p>
          <button
            type="button"
            className="button-accent"
            disabled={start.isPending}
            onClick={() => start.mutate(undefined)}
          >
            <Icon name="play" />
            Start the stage
          </button>
        </>
      )}
    </ControlBar>
  );
}

function ClockControl(props: { stage: StageDetails; live: LiveDetails; updatedAt: number }) {
  const { stage, live, updatedAt } = props;
  const { clock, progress } = live;
  const seconds = useSecondsSince(updatedAt);
  const changeClock = useChangeClock(stage.id);
  const change = (changed: Partial<LiveDetails["clock"]>) =>
    changeClock.mutate({ ...clock, ...changed, version: stage.version });
  const kilometre = kilometreNow(progress, stage.distance_km, seconds);

  return (
    <ControlBar error={changeClock.error}>
      <p className="tabular-nums">
        <span className="text-lg font-semibold">
          {formatProgress(kilometre, stage.distance_km).ridden}
        </span>{" "}
        <span className="text-white/75">of {stage.distance_km} km</span>
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="button-accent"
          disabled={changeClock.isPending}
          onClick={() => change({ is_running: !clock.is_running })}
        >
          <Icon name={clock.is_running ? "pause" : "play"} />
          {clock.is_running ? "Pause" : "Continue"}
        </button>
        <fieldset
          className="flex rounded-lg bg-header-soft p-1"
          disabled={changeClock.isPending}
        >
          <legend className="sr-only">Speed</legend>
          {SPEEDS.map((speed) => (
            <button
              key={speed}
              type="button"
              aria-pressed={speed === clock.speed}
              className="min-h-8 min-w-11 cursor-pointer rounded-md px-2 font-medium hover:bg-header disabled:cursor-wait aria-pressed:bg-white aria-pressed:text-header"
              onClick={() => change({ speed })}
            >
              ×{speed}
            </button>
          ))}
        </fieldset>
      </div>
    </ControlBar>
  );
}

/** Stays in sight, because the race goes on while the commissaire scrolls. */
function ControlBar({ error, children }: { error: Error | null; children: ReactNode }) {
  return (
    <section
      aria-label="Stage control"
      className="stage-bar sticky top-0 z-10 -mx-4 mb-6 bg-header px-4 py-3 text-white sm:top-2 sm:mx-0 sm:rounded-xl"
    >
      <div className="flex min-h-10 flex-wrap items-center justify-between gap-x-6 gap-y-2">
        {children}
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-danger">
          {error.message}
        </p>
      )}
    </section>
  );
}
