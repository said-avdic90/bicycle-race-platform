import { Link, useSearchParams } from "react-router";

import type { Standings } from "../../api/races";
import { type Classification, CLASSIFICATIONS, findLeader, isClassification } from "./classifications";
import { Jersey } from "./Jersey";

interface JerseyChoiceProps {
  /** Empty while they are loading. */
  standings: Standings | undefined;
  current: Classification;
}

/** Five jerseys with their leaders. Each one opens its classification. */
export function JerseyChoice({ standings, current }: JerseyChoiceProps) {
  const [searchParams] = useSearchParams();

  return (
    <nav aria-label="Classifications" className="mb-6">
      <ul className="grid grid-cols-5 gap-1 md:gap-3">
        {Object.keys(CLASSIFICATIONS)
          .filter(isClassification)
          .map((classification) => (
            <li key={classification}>
              <Link
                to={`?${new URLSearchParams({ ...Object.fromEntries(searchParams), classification })}`}
                preventScrollReset
                aria-current={classification === current ? "page" : undefined}
                className="card block h-full py-2 transition-colors hover:border-control aria-[current]:border-primary aria-[current]:bg-primary-soft aria-[current]:ring-1 aria-[current]:ring-primary md:p-3"
              >
                <span className="flex flex-col items-center gap-1 text-xs font-medium md:flex-row md:gap-2 md:text-base">
                  <Jersey classification={classification} />
                  {CLASSIFICATIONS[classification].title}
                </span>
                {standings && <Leader standings={standings} classification={classification} />}
              </Link>
            </li>
          ))}
      </ul>
    </nav>
  );
}

/** On a phone there is no room for it, and the leader is the first row of the table anyway. */
function Leader(props: { standings: Standings; classification: Classification }) {
  const leader = findLeader(props.standings, props.classification);

  return (
    <span className="mt-2 hidden text-sm md:block">
      <span className="block font-semibold">{leader ? leader.name : "Nobody yet"}</span>
      {leader && <span className="block text-muted tabular-nums">{leader.value}</span>}
    </span>
  );
}
