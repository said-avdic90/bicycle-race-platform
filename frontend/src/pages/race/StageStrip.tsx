import { useEffect, useRef } from "react";
import { Link } from "react-router";

import type { EditionDetails } from "../../api/races";
import { Icon } from "../../components/Icon";
import { SmallStageProfile } from "../../components/StageProfile";
import { StageState } from "../../components/StageState";
import { formatShortDate, formatStage } from "../../format";

type Stage = EditionDetails["stages"][number];

/** All stages of a tour in one row. If they do not fit, the row scrolls sideways. */
export function StageStrip({ edition }: { edition: EditionDetails }) {
  const strip = useRef<HTMLOListElement>(null);
  const current = useRef<HTMLLIElement>(null);

  // On a phone the row opens at the stage of the moment, not at the first one.
  useEffect(() => {
    if (strip.current && current.current) {
      const { offsetLeft, offsetWidth } = current.current;
      strip.current.scrollLeft = offsetLeft - (strip.current.clientWidth - offsetWidth) / 2;
    }
  }, []);

  return (
    <section aria-label="Stages" className="mt-6">
      {/* The padding leaves room for the focus outline, which the scrolling row would cut off. */}
      <ol
        ref={strip}
        className="relative -mx-4 -my-1 grid auto-cols-[minmax(8.4rem,1fr)] grid-flow-col gap-2 overflow-x-auto px-4 py-1"
      >
        {edition.stages.map((stage) => {
          const isCurrent = stage.id === edition.next_stage?.id;
          return (
            <li key={stage.id} ref={isCurrent ? current : undefined}>
              <StageCard stage={stage} isCurrent={isCurrent} />
            </li>
          );
        })}
      </ol>
      <p className="mt-2 text-xs text-muted">Schematic profiles</p>
    </section>
  );
}

function StageCard({ stage, isCurrent }: { stage: Stage; isCurrent: boolean }) {
  const isOfficial = stage.state === "official";

  return (
    <Link
      to={`/stages/${stage.id}`}
      className={`card block h-full p-2.5 text-sm transition-colors hover:border-control ${
        isCurrent ? "border-primary ring-1 ring-primary" : ""
      }`}
    >
      <h2 className="flex items-center justify-between text-base font-semibold">
        Stage {stage.number}
        {isOfficial && (
          <span className="text-success">
            <Icon name="check" />
            <span className="sr-only">, official</span>
          </span>
        )}
      </h2>
      <SmallStageProfile
        stage={stage}
        waypoints={stage.waypoints}
        color={isOfficial ? "fill-primary" : "fill-primary-line"}
      />
      <p className="mt-1.5 text-xs text-muted">{formatStage(stage)}</p>
      <StageNews stage={stage} />
    </Link>
  );
}

/** What matters most about the stage: who won it, what happens now, or when it starts. */
function StageNews({ stage }: { stage: Stage }) {
  if (stage.winner) {
    return (
      <p className="font-medium">
        <span className="sr-only">Won by </span>
        {stage.winner.rider_name}
      </p>
    );
  }
  return stage.state === "scheduled" ? (
    <p className="font-medium">{formatShortDate(stage.date)}</p>
  ) : (
    <p className="mt-1">
      <StageState state={stage.state} isSmall />
    </p>
  );
}
