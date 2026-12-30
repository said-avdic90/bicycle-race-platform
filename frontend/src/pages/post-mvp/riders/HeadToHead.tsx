import { type ReactNode, useId, useState } from "react";

import { Jersey } from "../Jersey";
import { SeasonRiderLink } from "../SeasonLinks";
import {
  duel,
  RIDER_STATISTICS,
  type RiderStatistics,
  type Skill,
  SKILL_NAMES,
} from "../season/riderStatistics";

const COMPARED_SKILLS: Skill[] = ["flat", "hilly", "mountain"];

/** Whoever of the same type is closest in the ranking makes the best comparison. */
function findRival({ rider, rank }: RiderStatistics): RiderStatistics | undefined {
  return RIDER_STATISTICS.filter((one) => one.rider !== rider && one.rider.type === rider.type)
    .sort((a, b) => Math.abs(a.rank - rank) - Math.abs(b.rank - rank))
    .at(0);
}

export function HeadToHead({ statistics }: { statistics: RiderStatistics }) {
  const [rivalId, setRivalId] = useState(() => findRival(statistics)?.rider.id);
  const id = useId();
  const rival = RIDER_STATISTICS.find(({ rider }) => rider.id === rivalId);

  return (
    <section aria-labelledby={id} className="card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id={id} className="text-lg font-semibold">
            Head to head
          </h2>
          <p className="mt-0.5 text-sm text-muted">Who finished ahead when both rode.</p>
        </div>
        <select
          aria-label="Compare with"
          className="text-field cursor-pointer text-sm"
          value={rivalId}
          onChange={(event) => setRivalId(event.target.value)}
        >
          {RIDER_STATISTICS.filter(({ rider }) => rider !== statistics.rider)
            .toSorted((a, b) => a.rider.name.localeCompare(b.rider.name))
            .map(({ rider }) => (
              <option key={rider.id} value={rider.id}>
                {rider.name}
              </option>
            ))}
        </select>
      </div>
      {rival && <Comparison one={statistics} other={rival} />}
    </section>
  );
}

function Comparison({ one, other }: { one: RiderStatistics; other: RiderStatistics }) {
  const { together, ahead } = duel(one, other);
  const behind = together - ahead;

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <Side statistics={one}>{ahead}</Side>
        <p className="text-center text-sm text-muted">{together} stages together</p>
        <Side statistics={other} isRight>
          {behind}
        </Side>
      </div>
      {together > 0 && (
        <div aria-hidden="true" className="mt-3 flex h-2 gap-0.5 *:rounded-full">
          <span className="bg-primary" style={{ width: `${(ahead / together) * 100}%` }} />
          <span className="flex-1 bg-primary-line" />
        </div>
      )}
      <table className="mt-4 w-full text-sm">
        <caption className="sr-only">
          {one.rider.name} next to {other.rider.name}
        </caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">{one.rider.name}</th>
            <th scope="col">What</th>
            <th scope="col">{other.rider.name}</th>
          </tr>
        </thead>
        <tbody>
          <Row name="Season points" values={[one.points, other.points]} />
          <Row name="In the first ten" values={[one.topTens, other.topTens]} />
          {COMPARED_SKILLS.map((skill) => (
            <Row
              key={skill}
              name={SKILL_NAMES[skill]}
              values={[Math.round(one.skills[skill] ?? 0), Math.round(other.skills[skill] ?? 0)]}
              unit="%"
            />
          ))}
        </tbody>
      </table>
    </>
  );
}

interface SideProps {
  statistics: RiderStatistics;
  isRight?: boolean;
  children: ReactNode;
}

function Side({ statistics: { rider }, isRight = false, children }: SideProps) {
  return (
    <div className={`flex flex-1 items-center gap-3 ${isRight ? "flex-row-reverse text-right" : ""}`}>
      <Jersey team={rider.team.name} bib={rider.bib} size="size-11 max-sm:hidden" />
      <div className="text-sm">
        <p className="text-3xl font-semibold">{children}</p>
        <SeasonRiderLink rider={rider} />
      </div>
    </div>
  );
}

/** The better number is bold. */
function Row({ name, values: [one, other], unit = "" }: { name: string; values: [number, number]; unit?: string }) {
  return (
    <tr className="border-t border-line">
      <td className={`w-16 py-2 tabular-nums ${one > other ? "font-semibold" : "text-muted"}`}>
        {one}
        {unit}
      </td>
      <th scope="row" className="py-2 text-center font-normal text-muted">
        {name}
      </th>
      <td
        className={`w-16 py-2 text-right tabular-nums ${other > one ? "font-semibold" : "text-muted"}`}
      >
        {other}
        {unit}
      </td>
    </tr>
  );
}
