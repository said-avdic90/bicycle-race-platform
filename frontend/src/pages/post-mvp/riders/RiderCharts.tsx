import { RIDER_TYPE_NAMES } from "../../../format";
import { BarList } from "../charts/BarList";
import { ChartCard } from "../charts/ChartCard";
import { ColumnChart } from "../charts/ColumnChart";
import { SEASON } from "../season/calendar";
import {
  averageSkill,
  RIDER_STATISTICS,
  type RiderStatistics,
  type Skill,
  SKILL_NAMES,
} from "../season/riderStatistics";
import { earlierSeasonsOf } from "../season/season";

const SKILLS: Skill[] = ["flat", "hilly", "mountain", "sprint", "climb"];

function showShare(value: number | null): string {
  return value === null ? "–" : `${Math.round(value)}%`;
}

export function RiderSkills({ statistics: { rider, skills } }: { statistics: RiderStatistics }) {
  const typeName = RIDER_TYPE_NAMES[rider.type].toLowerCase();
  const sameType = RIDER_STATISTICS.filter((one) => one.rider.type === rider.type);
  const usualFor = (skill: Skill) => averageSkill(sameType, skill) ?? 0;

  return (
    <ChartCard
      title="Strengths"
      text="Which part of the field the rider usually beats."
      data={{
        titles: ["Where", rider.name, `Average ${typeName}`],
        rows: SKILLS.map((skill) => [
          SKILL_NAMES[skill],
          showShare(skills[skill]),
          showShare(usualFor(skill)),
        ]),
      }}
    >
      <BarList
        highest={100}
        usualName={`The average ${typeName}`}
        bars={SKILLS.map((skill) => ({
          id: skill,
          name: SKILL_NAMES[skill],
          value: skills[skill] ?? 0,
          text: showShare(skills[skill]),
          usual: usualFor(skill),
        }))}
      />
    </ChartCard>
  );
}

export function CareerChart({ statistics }: { statistics: RiderStatistics }) {
  const earlier = earlierSeasonsOf(statistics.rider);
  if (earlier.length === 0) {
    return <FirstSeason />;
  }
  const seasons = [
    ...earlier,
    { year: SEASON, points: statistics.points, stageWins: statistics.stageWins },
  ];

  return (
    <ChartCard
      title="Season by season"
      text="Season points and stage wins, for the last five years at most."
      data={{
        titles: ["Season", "Points", "Stage wins"],
        rows: seasons.map(({ year, points, stageWins }) => [year, points, stageWins]),
      }}
    >
      <ColumnChart
        columns={seasons.map(({ year, points, stageWins }) => ({
          label: String(year),
          note: `${stageWins} ${stageWins === 1 ? "win" : "wins"}`,
          value: points,
        }))}
        mainLabel={String(SEASON)}
        isTall
      />
    </ChartCard>
  );
}

function FirstSeason() {
  return (
    <section aria-labelledby="career" className="card p-4 sm:p-5">
      <h2 id="career" className="text-lg font-semibold">
        Season by season
      </h2>
      <p className="mt-0.5 text-sm text-muted">
        {SEASON} is the first season as a professional, so there is nothing to compare it with yet.
      </p>
    </section>
  );
}
