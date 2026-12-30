import { Link, Navigate } from "react-router";

import { type OwnEditionDetails, usePublish } from "../../api/raceSetup";
import { ControlProblem } from "../../components/ControlPanel";
import { SmallStageProfile } from "../../components/StageProfile";
import { Statistics } from "../../components/Statistics";
import { formatShortDate, formatStage, RACE_TYPE_NAMES } from "../../format";
import { useOwnRace } from "./RaceSetupPage";

export function ReviewAndPublish() {
  const edition = useOwnRace();

  // Publishing ends here too: the first part says that everyone can see the race now.
  return edition.is_published ? (
    <Navigate to={`/setup/${edition.id}`} replace />
  ) : (
    <Review edition={edition} />
  );
}

function Review({ edition }: { edition: OwnEditionDetails }) {
  const teams = new Set(edition.start_list.map((entry) => entry.team_id));

  return (
    <section aria-label="Review and publish">
      <h2 className="text-xl font-semibold">Review and publish</h2>
      <p className="text-sm text-muted">{RACE_TYPE_NAMES[edition.type]} race</p>
      <Statistics
        items={[
          ["Stages", edition.stage_count],
          ["Teams", teams.size],
          ["Riders", edition.start_list.length],
        ]}
      />
      {edition.stage_count === 0 ? (
        <p className="card mt-4 p-4 sm:px-6">
          Add at least one stage before you publish the race.{" "}
          <Link to=".." relative="path" className="name-link font-medium text-primary">
            Go to the stages
          </Link>
        </p>
      ) : (
        <>
          <StagesToPublish stages={edition.stages} />
          <Publish edition={edition} />
        </>
      )}
    </section>
  );
}

function StagesToPublish({ stages }: Pick<OwnEditionDetails, "stages">) {
  return (
    <>
      <ol
        aria-label="Stages"
        className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(8.4rem,1fr))] gap-2"
      >
        {stages.map((stage) => (
          <li key={stage.id} className="card p-2.5 text-sm">
            <h3 className="text-base font-semibold">Stage {stage.number}</h3>
            <SmallStageProfile
              stage={stage}
              waypoints={stage.waypoints}
              color="fill-primary-line"
            />
            <p className="mt-1.5 text-xs text-muted">{formatStage(stage)}</p>
            <p className="font-medium">{formatShortDate(stage.date)}</p>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-muted">Schematic profiles</p>
    </>
  );
}

function Publish({ edition }: { edition: OwnEditionDetails }) {
  const publish = usePublish(edition.id);

  return (
    <div className="mt-6 rounded-2xl bg-header p-5 text-white sm:px-6">
      {edition.start_list.length === 0 && (
        <p className="mb-3 font-semibold">
          The start list is empty. You can add riders later, but the race cannot start without them.
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <p className="max-w-xl text-white/75">
          Everyone will see the race on the home page, and it cannot go back to a draft. You can
          still change it until its first stage starts.
        </p>
        <button
          type="button"
          className="button-accent"
          disabled={publish.isPending}
          onClick={() => publish.mutate(undefined)}
        >
          Publish race
        </button>
      </div>
      {publish.error && (
        <div className="mt-4 rounded-lg bg-surface px-4 pb-3">
          <ControlProblem error={publish.error} />
        </div>
      )}
    </div>
  );
}
