import type { ReactNode } from "react";

import { formatGap } from "../../../format";
import type { Classification } from "../../race/classifications";
import { Jersey } from "../../race/Jersey";
import { SeasonRiderLink, SeasonTeamLink } from "../SeasonLinks";
import type { SeasonRace } from "../season/season";

const ROWS = 5;

interface StandingRow {
  id: string;
  place: number;
  name: ReactNode;
  value: ReactNode;
}

/** The other four classifications. The general one is above, stage by stage. */
export function Standings({ race }: { race: SeasonRace }) {
  return (
    <section aria-labelledby="standings" className="mt-8">
      <h2 id="standings" className="mb-3 text-xl font-semibold">
        Other classifications
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Standing
          title="Points"
          jersey="points"
          rows={race.points.map(({ rider, place, points }) => ({
            id: rider.id,
            place,
            name: <SeasonRiderLink rider={rider} />,
            value: points,
          }))}
        />
        <Standing
          title="Mountains"
          jersey="mountains"
          rows={race.mountains.map(({ rider, place, points }) => ({
            id: rider.id,
            place,
            name: <SeasonRiderLink rider={rider} />,
            value: points,
          }))}
        />
        <Standing
          title="Youth"
          jersey="youth"
          rows={race.youth.map(({ rider, place, gapSeconds }) => ({
            id: rider.id,
            place,
            name: <SeasonRiderLink rider={rider} />,
            value: formatGap(gapSeconds),
          }))}
        />
        <Standing
          title="Teams"
          jersey="team"
          rows={race.teams.map(({ team, place, gapSeconds }) => ({
            id: team.id,
            place,
            name: <SeasonTeamLink team={team} />,
            value: formatGap(gapSeconds),
          }))}
        />
      </div>
    </section>
  );
}

interface StandingProps {
  title: string;
  /** What the leader wears. */
  jersey: Classification;
  rows: StandingRow[];
}

function Standing({ title, jersey, rows }: StandingProps) {
  return (
    <div className="card">
      <h3 className="flex items-center gap-2 px-4 pt-4 pb-2 font-semibold">
        <Jersey classification={jersey} />
        {title}
      </h3>
      <ol className="divide-y divide-line border-t border-line text-sm">
        {rows.slice(0, ROWS).map(({ id, place, name, value }) => (
          <li key={id} className="flex items-baseline gap-2 px-4 py-2">
            <span className="w-4 text-muted tabular-nums">{place}</span>
            <span className={`min-w-0 flex-1 ${place === 1 ? "font-semibold" : ""}`}>{name}</span>
            <span className="tabular-nums">{value}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
