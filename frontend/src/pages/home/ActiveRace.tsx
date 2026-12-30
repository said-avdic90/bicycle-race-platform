import { Link } from "react-router";

import type { ActiveEdition } from "../../api/home";
import { type StageSummary, useStage } from "../../api/races";
import { useSession } from "../../api/session";
import { RiderLink } from "../../components/ProfileLinks";
import { RaceBanner, RaceTitle, StageButton } from "../../components/RaceBanner";
import { RowName } from "../../components/ResultTable";
import { StageCourse } from "../../components/StageCourse";
import { formatGap } from "../../format";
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
      <RaceBanner
        edition={edition}
        title={isSignedIn ? <RaceTitle edition={edition} /> : title}
        note={
          stage.state === "live" &&
          (isSignedIn ? (
            <Road stageId={stage.id} />
          ) : (
            "Groups, time gaps and events are open to signed-in users."
          ))
        }
        action={
          isSignedIn ? (
            <StageButton edition={edition} />
          ) : (
            <Link to="/demo-users" className="button-accent">
              Sign in to follow the race
            </Link>
          )
        }
      >
        <StageCourse
          stage={stage}
          waypoints={edition.waypoints}
          progress={edition.progress}
          updatedAt={updatedAt}
          background="dark"
        />
      </RaceBanner>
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

/** Only for signed-in users, because the server shows the groups to nobody else. */
function Road({ stageId }: { stageId: number }) {
  const stage = useStage(String(stageId));

  return stage.data?.live && describeRoad(stage.data.live.groups);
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
