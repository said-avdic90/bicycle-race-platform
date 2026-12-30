import { Link } from "react-router";

import type { ActiveEdition } from "../../api/home";
import { type StageSummary, useStage } from "../../api/races";
import { useSession } from "../../api/session";
import { RaceLink } from "../../components/ProfileLinks";
import { RaceBanner, StageButton } from "../../components/RaceBanner";
import { StageCourse } from "../../components/StageCourse";
import { TopTen } from "../../components/TopTen";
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
        title={isSignedIn ? <RaceLink edition={edition} /> : title}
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
        <div className="card p-4 sm:p-6">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
            <h3 className="text-xl font-semibold tracking-tight">
              {stage.state === "live" ? "Live top 10" : "Unofficial top 10"}
            </h3>
            <p className="text-sm text-muted">
              {stage.state === "live"
                ? "Order on the road, with the gap to the first rider"
                : "It can still change until the result is confirmed"}
            </p>
          </div>
          <TopTen rows={edition.top_ten} hasLinks={isSignedIn} />
        </div>
      )}
    </section>
  );
}

/** Only for signed-in users, because the server shows the groups to nobody else. */
function Road({ stageId }: { stageId: number }) {
  const stage = useStage(String(stageId));

  return stage.data?.live && describeRoad(stage.data.live.groups);
}
