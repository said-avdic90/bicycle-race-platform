import { Navigate } from "react-router";

import { type OwnEditionDetails, usePublish } from "../../api/raceSetup";
import { ControlPanel, ControlProblem } from "../../components/ControlPanel";
import { formatDate, RACE_TYPE_NAMES } from "../../format";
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
  const publish = usePublish(edition.id);
  const teams = new Set(edition.start_list.map((entry) => entry.team_id));
  const facts: [string, string | number][] = [
    ["Type", RACE_TYPE_NAMES[edition.type]],
    ["Stages", edition.stage_count],
    ["Teams", teams.size],
    ["Riders", edition.start_list.length],
    ["Starts", edition.start_date ? formatDate(edition.start_date) : "No date yet"],
  ];

  return (
    <ControlPanel title="Review and publish">
      <dl>
        {facts.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-3 border-b border-blue-200 py-2">
            <dt className="text-slate-600">{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {edition.stage_count === 0 ? (
        <p className="mt-4">Add at least one stage before you publish the race.</p>
      ) : (
        <>
          {edition.start_list.length === 0 && (
            <p className="mt-4 font-medium">
              The start list is empty. You can add riders later, but the race cannot start without
              them.
            </p>
          )}
          <p className="mt-4">
            Everyone will see the race on the home page, and it cannot go back to a draft. You can
            still change it until its first stage starts.
          </p>
          <button
            type="button"
            className="button-primary mt-4"
            disabled={publish.isPending}
            onClick={() => publish.mutate(undefined)}
          >
            Publish race
          </button>
        </>
      )}
      <ControlProblem error={publish.error} />
    </ControlPanel>
  );
}
