import { Link } from "react-router";

import type { ListedEdition } from "../../api/races";
import { Icon } from "../../components/Icon";
import { RaceLink } from "../../components/ProfileLinks";
import { RaceBanner, StageButton } from "../../components/RaceBanner";
import { RaceLeader } from "../../components/RaceLeader";
import { SmallStageProfile } from "../../components/StageProfile";
import { formatDateRange, formatStage, STAGE_STATE_NAMES } from "../../format";

type Stage = ListedEdition["stages"][number];

/** An active race: who leads it, and how far through its stages it is. */
export function CurrentRace({ edition }: { edition: ListedEdition }) {
  return (
    <RaceBanner
      edition={edition}
      title={<RaceLink edition={edition} />}
      note={formatDateRange(edition.start_date, edition.end_date)}
      action={<StageButton edition={edition} />}
    >
      {edition.leader && (
        <div className="mt-5 px-5 sm:px-6">
          <RaceLeader
            leader={edition.leader}
            text={`Leads after stage ${edition.leader.after_stage}`}
            mutedText="text-white/75"
          />
        </div>
      )}
      <ol
        aria-label="Stages"
        className="mt-6 grid auto-cols-[minmax(2.75rem,1fr)] grid-flow-col gap-0.5 overflow-x-auto"
      >
        {edition.stages.map((stage) => (
          <li key={stage.id}>
            <StageLink stage={stage} isCurrent={stage.id === edition.next_stage?.id} />
          </li>
        ))}
      </ol>
    </RaceBanner>
  );
}

function StageLink({ stage, isCurrent }: { stage: Stage; isCurrent: boolean }) {
  const isOfficial = stage.state === "official";

  return (
    <Link
      to={`/stages/${stage.id}`}
      // The scrolling row would cut off an outline outside the link.
      className={`block pt-3 transition-colors hover:bg-header-soft focus-visible:-outline-offset-2 ${
        isCurrent ? "bg-header-soft" : ""
      }`}
    >
      <SmallStageProfile
        stage={stage}
        waypoints={stage.waypoints}
        color={stageColor(isOfficial, isCurrent)}
        height="h-16 sm:h-24"
      />
      <span className="block px-1 py-2.5 text-center text-sm">
        <span className="flex items-center justify-center gap-1 font-medium">
          <span className="max-sm:sr-only">Stage</span> {stage.number}
          {isOfficial && <Icon name="check" />}
          <span className="sr-only">, {STAGE_STATE_NAMES[stage.state]}</span>
        </span>
        <span className="hidden truncate text-xs text-white/75 md:block">{formatStage(stage)}</span>
      </span>
    </Link>
  );
}

function stageColor(isOfficial: boolean, isCurrent: boolean): string {
  if (isOfficial) {
    return "fill-accent";
  }
  return isCurrent ? "fill-white" : "fill-profile";
}
