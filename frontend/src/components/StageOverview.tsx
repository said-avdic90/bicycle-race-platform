import { type StageDetails, useStage } from "../api/races";
import {
  formatGap,
  formatStage,
  formatTime,
  RESULT_STATUS_NAMES,
  STAGE_STATE_NAMES,
} from "../format";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "./Messages";
import { RiderLink } from "./ProfileLinks";
import { ResultTable, RiderName } from "./ResultTable";

type Waypoint = StageDetails["waypoints"][number];

export function StageOverview({ stageId }: { stageId: string }) {
  const stage = useStage(stageId);

  if (stage.isPending) {
    return <LoadingMessage>Loading the stage…</LoadingMessage>;
  }
  if (stage.isError) {
    return <ErrorMessage error={stage.error} />;
  }
  return (
    <>
      <p>{formatStage(stage.data)}</p>
      <h2 className="mt-8 mb-3 text-xl font-semibold">Result</h2>
      <StageResult stage={stage.data} />
      <h2 className="mt-8 mb-3 text-xl font-semibold">Sprints and climbs</h2>
      <Waypoints stage={stage.data} />
    </>
  );
}

function StageResult({ stage }: { stage: StageDetails }) {
  if (stage.state !== "official") {
    return <EmptyMessage>{`${STAGE_STATE_NAMES[stage.state]}.`}</EmptyMessage>;
  }
  return (
    <ResultTable caption="Result" valueTitles={["Time", "Gap"]} rows={stage.results}>
      {(row) => ({
        key: row.entry.id,
        position: row.position ?? "–",
        name: (
          <>
            <RiderName entry={row.entry} />
            {row.status !== "FINISHED" && (
              <span className="block text-sm font-medium">{RESULT_STATUS_NAMES[row.status]}</span>
            )}
          </>
        ),
        values: [
          row.time_seconds === null ? "" : formatTime(row.time_seconds),
          row.gap_seconds === null ? "" : formatGap(row.gap_seconds),
        ],
      })}
    </ResultTable>
  );
}

function Waypoints({ stage }: { stage: StageDetails }) {
  if (stage.waypoints.length === 0) {
    return <EmptyMessage>This stage has no sprints or climbs.</EmptyMessage>;
  }
  // A one-day race has no classifications, so its sprints and climbs give no points.
  const givesPoints = stage.edition_type === "multi_stage";

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {stage.waypoints.map((waypoint) => (
        <li key={waypoint.id} className="rounded-lg border border-slate-200 bg-white p-4">
          <h3 className="font-semibold">{waypointTitle(waypoint)}</h3>
          <p className="text-sm text-slate-600">
            {waypoint.kilometre} km of {stage.distance_km} km
          </p>
          <ol className="mt-2 grid gap-1">
            {waypoint.places.map((place) => (
              <li key={place.entry.id} className="flex justify-between gap-3">
                <span>
                  {place.position}.{" "}
                  <RiderLink id={place.entry.rider_id} name={place.entry.rider_name} />
                </span>
                {givesPoints && (
                  <span className="whitespace-nowrap text-slate-600">
                    {place.points === 1 ? "1 point" : `${place.points} points`}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ul>
  );
}

function waypointTitle(waypoint: Waypoint): string {
  return waypoint.kind === "sprint" ? "Sprint" : `Climb, category ${waypoint.category}`;
}
