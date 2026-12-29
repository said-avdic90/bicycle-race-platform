import { type StageDetails, useStage } from "../api/races";
import { useSession } from "../api/session";
import { formatGap, formatStage, formatTime, RESULT_STATUS_NAMES } from "../format";
import { EventEditor } from "./EventEditor";
import { EventList } from "./EventList";
import { LiveProgress, LiveStage } from "./LiveStage";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "./Messages";
import { RiderLink } from "./ProfileLinks";
import { ResultTable, RiderName } from "./ResultTable";
import { StageControl } from "./StageControl";
import { StageState } from "./StageState";

type Waypoint = StageDetails["waypoints"][number];

export function StageOverview({ stageId }: { stageId: string }) {
  const stage = useStage(stageId);
  const session = useSession();

  if (stage.isPending) {
    return <LoadingMessage>Loading the stage…</LoadingMessage>;
  }
  if (stage.isError) {
    return <ErrorMessage error={stage.error} />;
  }
  const { state, live } = stage.data;
  // The server checks the role again.
  const isCommissaire = session.data?.account?.role === "commissaire";
  const canEditEvents = isCommissaire && (state === "live" || state === "provisional");

  return (
    <>
      <p className="mb-6 flex flex-wrap justify-between gap-x-4">
        {formatStage(stage.data)}
        <StageState state={state} />
      </p>
      {live && (
        <LiveProgress stage={stage.data} live={live} updatedAt={stage.dataUpdatedAt} />
      )}
      {isCommissaire && <StageControl stage={stage.data} />}
      {canEditEvents && <EventEditor stage={stage.data} />}
      {live && <LiveStage stage={stage.data} live={live} />}
      {state === "provisional" && <UnofficialResult stage={stage.data} />}
      {state === "official" && <OfficialResult stage={stage.data} />}
      {state !== "scheduled" && !canEditEvents && <EventList events={stage.data.events} />}
      <h2 className="mt-8 mb-3 text-xl font-semibold">Sprints and climbs</h2>
      <Waypoints stage={stage.data} />
    </>
  );
}

function UnofficialResult({ stage }: { stage: StageDetails }) {
  return (
    <>
      <h2 className="text-xl font-semibold">Unofficial top 10</h2>
      <p className="mb-3 text-slate-600">
        The commissaire is reviewing the result. It can still change.
      </p>
      <ResultTable caption="Unofficial top 10" valueTitles={["Gap"]} rows={stage.top_ten}>
        {(row) => ({
          key: row.entry.id,
          position: row.position,
          name: <RiderName entry={row.entry} />,
          values: [formatGap(row.gap_seconds)],
        })}
      </ResultTable>
    </>
  );
}

function OfficialResult({ stage }: { stage: StageDetails }) {
  return (
    <>
      <h2 className="mb-3 text-xl font-semibold">Result</h2>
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
    </>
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
