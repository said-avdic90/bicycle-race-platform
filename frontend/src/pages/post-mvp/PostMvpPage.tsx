import type { ReactNode } from "react";
import { Link } from "react-router";

import { Icon } from "../../components/Icon";
import { FinishRoad } from "./fantasy-zone/FinishRoad";
import { RESULT } from "./fantasy-zone/game";
import { ComingSoonPicture } from "./ComingSoonPicture";
import { Jersey } from "./Jersey";
import { RacesPicture, RidersPicture, TeamsPicture } from "./SeasonPictures";
import { RoadScene } from "./live-stream/RoadScene";

/** How features after the MVP could look. Their data is written in this folder, without a backend. */
export function PostMvpPage() {
  return (
    <>
      <div className="mb-4 rounded-2xl bg-header p-5 text-white sm:p-6">
        <h1 className="text-3xl font-semibold tracking-tight">Post-MVP</h1>
        <p className="mt-2 max-w-prose">A look at what could come after the MVP.</p>
        <p className="mt-3 text-sm text-white/75">
          Only sketches with made-up data. Nothing on these pages is saved.
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SketchCard
          to="/post-mvp/live-stream"
          title="Live stream"
          text="The TV picture of the race, live statistics, and every rider as a dot on the map."
          picture={
            <>
              <RoadScene seconds={0} />
              <span className="absolute inset-0 m-auto flex size-14 items-center justify-center rounded-full bg-header text-white">
                <Icon name="play" isFilled />
              </span>
            </>
          }
        />
        <SketchCard
          to="/post-mvp/fantasy-zone"
          title="Fantasy Zone"
          text="Predict the first five of a race, earn points, and beat your friends in leagues."
          picture={
            <>
              <FinishRoad />
              <span className="absolute inset-x-0 bottom-3 flex justify-center gap-3">
                {RESULT.slice(0, 3).map(({ bib, team }) => (
                  <Jersey key={bib} team={team} bib={bib} size="size-18" />
                ))}
              </span>
            </>
          }
        />
        <SketchCard
          to="/post-mvp/teams"
          title="Teams"
          text="The ranking of all teams, how their fight went, and who brought the points."
          picture={<TeamsPicture />}
        />
        <SketchCard
          to="/post-mvp/riders"
          title="Riders"
          text="Strengths, form, every result, and any two riders head to head."
          picture={<RidersPicture />}
        />
        <SketchCard
          to="/post-mvp/races"
          title="Races"
          text="How each race was won: stage by stage, the gaps, and all classifications."
          picture={<RacesPicture />}
        />
        <li className="overflow-hidden rounded-xl border border-dashed border-control">
          <CardContent
            title="Coming soon"
            text="The next idea is still on the drawing board."
            picture={<ComingSoonPicture />}
          />
        </li>
      </ul>
    </>
  );
}

interface CardContentProps {
  title: ReactNode;
  text: string;
  picture: ReactNode;
}

function SketchCard({ to, title, ...content }: CardContentProps & { to: string }) {
  return (
    <li className="card relative overflow-hidden transition hover:border-control hover:shadow-md">
      <CardContent
        title={
          // The link covers the whole card.
          <Link to={to} className="after:absolute after:inset-0">
            {title}
          </Link>
        }
        {...content}
      />
    </li>
  );
}

function CardContent({ title, text, picture }: CardContentProps) {
  return (
    <>
      <div className="relative aspect-video">{picture}</div>
      <div className="p-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted">{text}</p>
      </div>
    </>
  );
}
