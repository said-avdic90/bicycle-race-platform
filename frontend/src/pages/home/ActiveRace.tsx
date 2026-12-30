import { Link } from "react-router";

import type { ActiveEdition } from "../../api/home";
import { type StageSummary, useStage } from "../../api/races";
import { useSession } from "../../api/session";
import { kilometreNow } from "../../components/kilometreNow";
import { RiderLink } from "../../components/ProfileLinks";
import { RowName } from "../../components/ResultTable";
import { StageProfile } from "../../components/StageProfile";
import { StageState } from "../../components/StageState";
import { useSecondsSince } from "../../components/useSecondsSince";
import { formatDate, formatGap, formatProgress, formatStageOf } from "../../format";
import { describeRoad } from "./describeRoad";

interface ActiveRaceProps {
  edition: ActiveEdition;
  /** The stage that is next, live or waiting for its official result. */
  stage: StageSummary;
  updatedAt: number;
}

/** The race of the moment. Everyone sees where it is and who leads the stage. */
export function ActiveRace({ edition, stage, updatedAt }: ActiveRaceProps) {
  const session = useSession();
  const isSignedIn = Boolean(session.data?.account);
  const title = `${edition.name} ${edition.year}`;

  return (
    <section aria-label={title} className="mb-8 grid gap-4">
      <div className="overflow-hidden rounded-2xl bg-header text-white">
        <div className="p-5 pb-0 sm:px-6">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <StageState state={stage.state} />
            <span className="text-white/75">
              {formatStageOf(edition, stage)} · {formatDate(stage.date)}
            </span>
          </p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                {isSignedIn ? (
                  <Link to={`/races/${edition.id}`} className="hover:underline">
                    {title}
                  </Link>
                ) : (
                  title
                )}
              </h2>
              {stage.state === "live" && (
                <p className="mt-1 text-white/75">
                  {isSignedIn ? (
                    <Road stageId={stage.id} />
                  ) : (
                    "Groups, time gaps and events are open to signed-in users."
                  )}
                </p>
              )}
            </div>
            <Link
              to={isSignedIn ? `/stages/${stage.id}` : "/demo-users"}
              className="button-accent"
            >
              {isSignedIn ? BUTTON_TEXTS[stage.state] : "Sign in to follow the race"}
            </Link>
          </div>
        </div>
        <Course edition={edition} stage={stage} updatedAt={updatedAt} />
      </div>
      {edition.top_ten.length > 0 && (
        <TopTen
          title={stage.state === "live" ? "Live top 10" : "Unofficial top 10"}
          rows={edition.top_ten}
          hasLinks={isSignedIn}
        />
      )}
    </section>
  );
}

const BUTTON_TEXTS: Record<StageSummary["state"], string> = {
  scheduled: "See the stage",
  live: "Follow live",
  provisional: "See the result",
  official: "See the result",
};

/** Only for signed-in users, because the server shows the groups to nobody else. */
function Road({ stageId }: { stageId: number }) {
  const stage = useStage(String(stageId));

  return stage.data?.live && describeRoad(stage.data.live.groups);
}

function Course({ edition, stage, updatedAt }: ActiveRaceProps) {
  const seconds = useSecondsSince(updatedAt);
  const { distance_km: distanceKm, state } = stage;
  const kilometre = edition.progress
    ? kilometreNow(edition.progress, distanceKm, seconds)
    : state === "scheduled"
      ? 0
      : distanceKm;

  return (
    <>
      {edition.progress && (
        <p className="mt-4 px-5 sm:px-6">
          {kilometre < distanceKm ? (
            <>
              <span className="text-3xl font-semibold tabular-nums">
                {formatProgress(kilometre, distanceKm).left}
              </span>{" "}
              <span className="text-white/75">km to go</span>
            </>
          ) : (
            "The first riders have finished"
          )}
        </p>
      )}
      <StageProfile stage={stage} waypoints={edition.waypoints} kilometre={kilometre} />
      <p className="flex justify-between gap-4 px-5 py-2 text-xs text-white/75 sm:px-6">
        <span>Schematic profile</span>
        {edition.progress && <span className="tabular-nums">Updated {seconds} s ago</span>}
      </p>
    </>
  );
}

interface TopTenProps {
  title: string;
  rows: ActiveEdition["top_ten"];
  hasLinks: boolean;
}

function TopTen({ title, rows, hasLinks }: TopTenProps) {
  return (
    <div className="card @container p-4 sm:px-6">
      <h3 className="mb-2 text-lg font-semibold">{title}</h3>
      {/* The second five stand next to the first five, if there is room. */}
      <ol className="@3xl:grid @3xl:auto-cols-fr @3xl:grid-flow-col @3xl:grid-rows-5 @3xl:gap-x-10">
        {rows.map(({ entry, position, gap_seconds: gapSeconds }) => (
          <li key={entry.id} className="flex items-baseline gap-3 border-t border-line py-2">
            <span className="w-5 text-right text-muted tabular-nums">{position}</span>
            <span className="grow">
              <RowName
                name={
                  hasLinks ? (
                    <RiderLink id={entry.rider_id} name={entry.rider_name} />
                  ) : (
                    entry.rider_name
                  )
                }
                detail={entry.team_name}
              />
            </span>
            <span className="tabular-nums">{formatGap(gapSeconds)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
