import { useState } from "react";

import type { LiveDetails, StageDetails } from "../api/races";
import { formatGap, GROUP_NAMES } from "../format";
import { FavouriteStar } from "./FavouriteButton";
import { RiderLink } from "./ProfileLinks";
import { RaceProgress } from "./RaceProgress";
import { ResultTable, RiderName } from "./ResultTable";

type Group = LiveDetails["groups"][number];

/** The names of a larger group stay hidden until someone asks for them. */
const NAMES_SHOWN_AT_ONCE = 5;
const ROWS_SHOWN_AT_ONCE = 10;

interface LiveProgressProps {
  stage: StageDetails;
  live: LiveDetails;
  updatedAt: number;
}

export function LiveProgress({ stage, live, updatedAt }: LiveProgressProps) {
  return (
    <div className="mb-6 rounded-lg border border-slate-200 bg-white p-4">
      <RaceProgress
        progress={live.progress}
        distanceKm={stage.distance_km}
        updatedAt={updatedAt}
        waypoints={stage.waypoints}
      />
      {!live.clock.is_running && <p className="mt-2 font-medium">The stage is paused.</p>}
    </div>
  );
}

export function LiveStage({ stage, live }: { stage: StageDetails; live: LiveDetails }) {
  return (
    <div className="mt-8 grid items-start gap-8 md:grid-cols-2">
      <section aria-label="On the road">
        <h2 className="mb-3 text-xl font-semibold">On the road</h2>
        <ol className="rounded-lg bg-white">
          {live.groups.map((group, index) => (
            <GroupItem key={index} group={group} distanceKm={stage.distance_km} />
          ))}
        </ol>
      </section>
      {stage.edition_type === "multi_stage" && <VirtualGeneral rows={live.virtual_general} />}
    </div>
  );
}

function GroupItem({ group, distanceKm }: { group: Group; distanceKm: number }) {
  const { entries } = group;

  return (
    <li className="border-b border-slate-200 px-3 py-2 last:border-0">
      <p className="flex justify-between gap-3">
        <span className="font-medium">
          {GROUP_NAMES[group.kind]} ({entries.length})
        </span>
        <span className="tabular-nums">{formatGap(group.gap_seconds)}</span>
      </p>
      {group.kilometre >= distanceKm && <p className="text-sm text-slate-600">Finished</p>}
      <details open={entries.length <= NAMES_SHOWN_AT_ONCE} className="mt-1 text-sm">
        <summary className="cursor-pointer text-slate-600">Riders</summary>
        <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
          {entries.map((entry) => (
            <li key={entry.id}>
              <RiderLink id={entry.rider_id} name={entry.rider_name} />
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}

function VirtualGeneral({ rows }: { rows: LiveDetails["virtual_general"] }) {
  const [showsAll, setShowsAll] = useState(false);

  return (
    <section aria-label="Virtual general classification">
      <h2 className="text-xl font-semibold">Virtual general classification</h2>
      <p className="mb-3 text-sm text-slate-600">
        If the stage ended with these gaps, without time bonuses.
      </p>
      <ResultTable
        caption="Virtual general classification"
        valueTitles={["Gap"]}
        rows={showsAll ? rows : rows.slice(0, ROWS_SHOWN_AT_ONCE)}
      >
        {(row) => ({
          key: row.entry.id,
          position: row.position,
          name: (
            <div className="flex items-start justify-between gap-3">
              <div>
                <RiderName entry={row.entry} />
              </div>
              <FavouriteStar riderId={row.entry.rider_id} name={row.entry.rider_name} />
            </div>
          ),
          values: [formatGap(row.gap_seconds)],
        })}
      </ResultTable>
      {rows.length > ROWS_SHOWN_AT_ONCE && (
        <button
          type="button"
          className="button-secondary mt-3"
          onClick={() => setShowsAll(!showsAll)}
        >
          {showsAll ? `Show the first ${ROWS_SHOWN_AT_ONCE}` : `Show all ${rows.length} riders`}
        </button>
      )}
    </section>
  );
}
