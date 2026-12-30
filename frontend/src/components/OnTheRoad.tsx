import type { GroupKind, LiveDetails } from "../api/races";
import { countRiders, formatGap, GROUP_NAMES } from "../format";
import { RiderLink } from "./ProfileLinks";

type Group = LiveDetails["groups"][number];

/** The names of a larger group stay hidden until someone asks for them. */
const NAMES_SHOWN_AT_ONCE = 5;

const LABEL_COLORS: Record<GroupKind, string> = {
  breakaway: "bg-accent text-on-accent",
  chasers: "bg-primary-line text-ink",
  peloton: "bg-primary text-on-primary",
  dropped: "bg-quiet text-muted",
};
const DOT_COLORS: Record<GroupKind, string> = {
  breakaway: "bg-accent",
  chasers: "bg-primary-line",
  peloton: "bg-primary",
  dropped: "bg-control",
};

interface OnTheRoadProps {
  groups: Group[];
  distanceKm: number;
}

/** The groups of the race, from the first to the last. */
export function OnTheRoad({ groups, distanceKm }: OnTheRoadProps) {
  return (
    <section aria-label="On the road">
      <h2 className="mb-3 text-xl font-semibold">On the road</h2>
      <div className="card-rows">
        {groups.length > 1 && <GapLine groups={groups} />}
        <ol>
          {groups.map((group, index) => (
            <GroupItem key={index} group={group} hasFinished={group.kilometre >= distanceKm} />
          ))}
        </ol>
      </div>
    </section>
  );
}

/**
 * The gaps as a picture: the leaders ride on the right, and a larger group is a larger dot.
 * Where dots overlap, the peloton is on top, and then whoever is ahead.
 */
function GapLine({ groups }: { groups: Group[] }) {
  const longestGap = Math.max(1, ...groups.map((group) => group.gap_seconds));

  return (
    <div aria-hidden="true" className="isolate border-b border-line px-6 py-3">
      <div className="relative h-10">
        <div className="absolute inset-x-0 top-1/2 border-t-2 border-dashed border-control" />
        {groups.map((group, index) => {
          const size = `${0.75 + Math.sqrt(group.entries.length) * 0.2}rem`;
          return (
            <span
              key={index}
              className={`absolute top-1/2 -translate-1/2 rounded-full ring-2 ring-surface ${DOT_COLORS[group.kind]}`}
              style={{
                left: `${100 - (group.gap_seconds / longestGap) * 100}%`,
                width: size,
                height: size,
                zIndex: group.kind === "peloton" ? groups.length : groups.length - 1 - index,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

function GroupItem({ group, hasFinished }: { group: Group; hasFinished: boolean }) {
  const { entries } = group;

  return (
    <li className="border-b border-line px-4 py-3 last:border-0">
      <p className="flex items-center gap-3">
        <span className={`badge ${LABEL_COLORS[group.kind]}`}>
          {GROUP_NAMES[group.kind]} · {entries.length}
        </span>
        {hasFinished && <span className="text-sm text-muted">Finished</span>}
        <span className="ml-auto font-medium tabular-nums">{formatGap(group.gap_seconds)}</span>
      </p>
      <div className="mt-2 text-sm">
        {entries.length <= NAMES_SHOWN_AT_ONCE ? (
          <Names entries={entries} />
        ) : (
          <details>
            <summary className="cursor-pointer text-muted">
              Show {countRiders(entries.length)}
            </summary>
            <div className="mt-2">
              <Names entries={entries} />
            </div>
          </details>
        )}
      </div>
    </li>
  );
}

function Names({ entries }: { entries: Group["entries"] }) {
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1">
      {entries.map((entry) => (
        <li key={entry.id}>
          <RiderLink id={entry.rider_id} name={entry.rider_name} />
        </li>
      ))}
    </ul>
  );
}
