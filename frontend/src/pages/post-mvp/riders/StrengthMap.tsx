import { useState } from "react";
import { Link } from "react-router";

import type { RiderType } from "../../../api/profiles";
import { RIDER_TYPE_NAMES } from "../../../format";
import { ChartCard } from "../charts/ChartCard";
import { HOME_OF, KindMark } from "../charts/KindMark";
import { Tooltip } from "../charts/Tooltip";
import type { RiderStatistics } from "../season/riderStatistics";

const TICKS = [0, 25, 50, 75, 100];
const TYPES: RiderType[] = ["sprinter", "all_rounder", "climber"];

/** Every rider as a point: the further right, the faster on flat roads, the higher, the better uphill. */
export function StrengthMap({ riders }: { riders: RiderStatistics[] }) {
  const [readId, setReadId] = useState<string | null>(null);
  const points = riders.flatMap(({ rider, skills: { flat, mountain } }) =>
    flat === null || mountain === null ? [] : [{ rider, flat, mountain }],
  );
  const read = points.find(({ rider }) => rider.id === readId);

  return (
    <ChartCard
      title="Fast on the flat or strong in the mountains"
      text="Which part of the field a rider usually beats. Choose a point to open the rider."
      data={{
        titles: ["Rider", "Type", "Flat stages", "Mountain stages"],
        rows: points.map(({ rider, flat, mountain }) => [
          rider.name,
          RIDER_TYPE_NAMES[rider.type],
          `${Math.round(flat)}%`,
          `${Math.round(mountain)}%`,
        ]),
      }}
    >
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
        {TYPES.map((type) => (
          <li key={type} className="flex items-center gap-2">
            <KindMark type={HOME_OF[type]} />
            {RIDER_TYPE_NAMES[type]}
          </li>
        ))}
      </ul>
      <p className="mb-2 text-xs text-muted">Beaten on mountain stages</p>
      <div className="flex">
        <div aria-hidden="true" className="relative mr-3 w-9 text-right text-xs text-muted tabular-nums">
          {TICKS.map((tick) => (
            <span key={tick} className="absolute right-0 translate-y-1/2" style={{ bottom: `${tick}%` }}>
              {tick}%
            </span>
          ))}
        </div>
        <div className="relative h-80 flex-1 sm:h-96">
          {TICKS.map((tick) => (
            <span
              key={tick}
              className="absolute inset-x-0 border-t border-line"
              style={{ bottom: `${tick}%` }}
            />
          ))}
          {points.map(({ rider, flat, mountain }) => (
            <Link
              key={rider.id}
              to={`/post-mvp/riders/${rider.id}`}
              aria-label={rider.name}
              // The table below has the same links, one after the other.
              tabIndex={-1}
              className="absolute flex size-7 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full hover:z-1 hover:bg-primary-soft"
              style={{ left: `${flat}%`, bottom: `${mountain}%` }}
              onPointerEnter={() => setReadId(rider.id)}
              onPointerLeave={() => setReadId(null)}
            >
              <KindMark type={HOME_OF[rider.type]} />
            </Link>
          ))}
          {read && (
            <Tooltip left={read.flat} top={100 - read.mountain}>
              <p className="font-semibold">{read.rider.name}</p>
              <p className="text-white/80">{read.rider.team.name}</p>
              <p>
                Flat {Math.round(read.flat)}% · Mountains {Math.round(read.mountain)}%
              </p>
            </Tooltip>
          )}
        </div>
      </div>
      <div aria-hidden="true" className="relative mt-2 ml-12 h-5 text-xs text-muted tabular-nums">
        {TICKS.map((tick) => (
          <span key={tick} className="absolute -translate-x-1/2" style={{ left: `${tick}%` }}>
            {tick}%
          </span>
        ))}
      </div>
      <p className="text-right text-xs text-muted">Beaten on flat stages</p>
    </ChartCard>
  );
}
