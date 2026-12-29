import { Link } from "react-router";

import type { ActiveEdition } from "../../api/home";
import type { StageSummary } from "../../api/races";
import { useSession } from "../../api/session";
import { RaceProgress } from "../../components/RaceProgress";
import { ResultTable } from "../../components/ResultTable";
import { StageState } from "../../components/StageState";
import { formatGap } from "../../format";

interface TopTenCardProps {
  edition: ActiveEdition;
  stage: StageSummary;
  updatedAt: number;
}

/** The race of the moment, open to everyone: the live or unofficial top 10. */
export function TopTenCard({ edition, stage, updatedAt }: TopTenCardProps) {
  const session = useSession();
  const isGuest = session.isSuccess && !session.data.account;
  const title = `${edition.name} ${edition.year}`;

  return (
    <section
      aria-label={title}
      className="mt-6 rounded-lg border border-slate-300 bg-white p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-xl font-semibold">
          {title}
          {edition.type === "multi_stage" && ` · Stage ${stage.number}`}
        </h2>
        <StageState state={stage.state} />
      </div>
      {edition.progress && (
        <div className="mt-3">
          <RaceProgress
            progress={edition.progress}
            distanceKm={stage.distance_km}
            updatedAt={updatedAt}
          />
        </div>
      )}
      <h3 className="mt-4 mb-1 font-semibold">
        {stage.state === "live" ? "Live top 10" : "Unofficial top 10"}
      </h3>
      <ResultTable caption="Top 10" valueTitles={["Gap"]} rows={edition.top_ten}>
        {(row) => ({
          key: row.entry.id,
          position: row.position,
          name: (
            <>
              <span className="font-medium">{row.entry.rider_name}</span>
              <span className="block text-sm text-slate-600">{row.entry.team_name}</span>
            </>
          ),
          values: [formatGap(row.gap_seconds)],
        })}
      </ResultTable>
      <Link
        to={isGuest ? "/demo-users" : `/stages/${stage.id}`}
        className="button-primary mt-4 inline-block"
      >
        {isGuest ? "Sign in to follow the full race" : "Follow the full race"}
      </Link>
    </section>
  );
}
