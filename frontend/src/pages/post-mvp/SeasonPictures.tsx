import { SmallStageProfile } from "../../components/StageProfile";
import { HOME_OF, KindMark } from "./charts/KindMark";
import { smoothPath } from "./charts/scale";
import { Jersey } from "./Jersey";
import { CALENDAR } from "./season/calendar";
import { RIDER_STATISTICS } from "./season/riderStatistics";
import { TEAM_STATISTICS } from "./season/teamStatistics";

/*
 * The pictures on the cards of the three statistics. They are small versions of the real charts,
 * without words, because the card says what is behind it.
 */

export function TeamsPicture() {
  return (
    <div className="flex size-full flex-wrap content-center justify-center gap-x-2 gap-y-1 bg-header px-6">
      {TEAM_STATISTICS.map(({ team, riders }) => (
        <Jersey key={team.id} team={team.name} bib={riders[0]?.rider.bib ?? 0} size="w-[21%]" />
      ))}
    </div>
  );
}

export function RidersPicture() {
  return (
    <div className="relative size-full bg-header">
      <div className="absolute inset-x-8 inset-y-6 border-b border-l border-white/40">
        {RIDER_STATISTICS.map(({ rider, skills: { flat, mountain } }) => (
          <span
            key={rider.id}
            className="absolute -translate-x-1/2 translate-y-1/2"
            style={{ left: `${flat ?? 0}%`, bottom: `${mountain ?? 0}%` }}
          >
            <KindMark type={HOME_OF[rider.type]} />
          </span>
        ))}
      </div>
    </div>
  );
}

export function RacesPicture() {
  const queenStage = CALENDAR.find(({ id }) => id === "tour-of-the-rivers")?.stages[4];

  return (
    <div className="relative size-full bg-header">
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-4 h-1/2 w-full fill-none stroke-2"
      >
        {TEAM_STATISTICS.toReversed().map(({ team, rank, rankByRace }) => (
          <path
            key={team.id}
            d={smoothPath(rankByRace.map((place, index) => [index * 11.1, place * 11]))}
            className={rank === 1 ? "stroke-accent stroke-4" : "stroke-profile"}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {queenStage && (
        <div className="absolute inset-x-0 bottom-0">
          <SmallStageProfile
            stage={queenStage}
            waypoints={queenStage.waypoints}
            color="fill-profile"
            height="h-20"
          />
        </div>
      )}
    </div>
  );
}
