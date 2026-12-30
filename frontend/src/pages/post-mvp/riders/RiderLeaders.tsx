import { Jersey } from "../Jersey";
import { SeasonRiderLink } from "../SeasonLinks";
import { RIDER_STATISTICS, type RiderStatistics } from "../season/riderStatistics";

const YOUNG_RIDER_MAX_AGE = 25;

const LEADERS: {
  title: string;
  score: (one: RiderStatistics) => number;
  text: (one: RiderStatistics) => string;
}[] = [
  { title: "Best of the season", score: ({ points }) => points, text: showPoints },
  {
    title: "Most stage wins",
    score: ({ stageWins }) => stageWins,
    text: ({ stageWins }) => `${stageWins} wins`,
  },
  {
    title: "Best sprinter",
    score: ({ rider, skills }) => (rider.type === "sprinter" ? (skills.sprint ?? 0) : 0),
    text: showBeaten("sprint"),
  },
  {
    title: "Best climber",
    score: ({ rider, skills }) => (rider.type === "climber" ? (skills.climb ?? 0) : 0),
    text: showBeaten("climb"),
  },
  {
    title: "Best young rider",
    score: ({ rider, points }) => (rider.age <= YOUNG_RIDER_MAX_AGE ? points : 0),
    text: showPoints,
  },
];

function showPoints({ points }: RiderStatistics): string {
  return `${points} points`;
}

function showBeaten(skill: "sprint" | "climb") {
  const where = skill === "sprint" ? "at sprints" : "on climbs";
  return ({ skills }: RiderStatistics) => `Beat ${Math.round(skills[skill] ?? 0)}% ${where}`;
}

/** The first rider in each of the things that fans ask about. */
export function RiderLeaders() {
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-3">
      {LEADERS.map(({ title, score, text }) => {
        // The statistics start with the best of the season, who also wins when two are level.
        const leader = RIDER_STATISTICS.reduce((best, one) => (score(one) > score(best) ? one : best));
        return (
          <li key={title} className="card flex items-center gap-3 p-4">
            <Jersey team={leader.rider.team.name} bib={leader.rider.bib} size="size-11" />
            <div className="min-w-0 text-sm">
              <p className="text-muted">{title}</p>
              <p className="text-base font-semibold">
                <SeasonRiderLink rider={leader.rider} />
              </p>
              <p>{text(leader)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
