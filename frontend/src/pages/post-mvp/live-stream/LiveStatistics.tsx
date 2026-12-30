import { GroupBadge } from "../../../components/GroupBadge";
import { formatGap, formatProgress, formatShortWaypoint } from "../../../format";
import { DISTANCE_KM } from "./course";
import { type Group, WAYPOINTS } from "./race";

interface LiveStatisticsProps {
  groups: Group[];
  leaders: Group;
  peloton: Group;
}

/** The numbers of the race, calculated from the same positions as the map. */
export function LiveStatistics({ groups, leaders, peloton }: LiveStatisticsProps) {
  const next = WAYPOINTS.find((waypoint) => waypoint.kilometre > leaders.kilometre);
  const toFinish = formatProgress(leaders.kilometre, DISTANCE_KM).left;

  return (
    <section aria-labelledby="statistics" className="card flex flex-col">
      <h2 id="statistics" className="px-4 pt-4 text-xl font-semibold">
        Live statistics
      </h2>
      <dl className="grid grid-cols-2 gap-4 p-4">
        <Value title="To go" value={toFinish} unit="km" />
        <Value title="Speed in front" value={leaders.speedKmh.toFixed(0)} unit="km/h" />
        <Value title="Gap to the peloton" value={formatGap(peloton.gapSeconds)} />
        <Value
          title={next ? `Next: ${formatShortWaypoint(next)}` : "Next: finish"}
          value={next ? (next.kilometre - leaders.kilometre).toFixed(1) : toFinish}
          unit="km"
        />
      </dl>
      <ul className="mt-auto border-t border-line">
        {groups.map((group) => (
          <li
            key={group.kind}
            className="flex items-center gap-3 border-b border-line px-4 py-2 last:border-0"
          >
            <GroupBadge kind={group.kind} riderCount={group.riders.length} />
            <span className="ml-auto text-sm text-muted tabular-nums">
              {group.speedKmh.toFixed(0)} km/h
            </span>
            <span className="w-14 text-right font-medium tabular-nums">
              {formatGap(group.gapSeconds)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Value({ title, value, unit }: { title: string; value: string; unit?: string }) {
  return (
    <div className="flex flex-col-reverse justify-end">
      <dt className="text-sm text-muted">{title}</dt>
      <dd className="text-2xl font-semibold tabular-nums">
        {value}
        {unit && <span className="text-base font-normal text-muted"> {unit}</span>}
      </dd>
    </div>
  );
}
