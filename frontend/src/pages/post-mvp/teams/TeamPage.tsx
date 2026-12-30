import { useParams } from "react-router";

import { Flag } from "../../../components/Flag";
import { Statistics } from "../../../components/Statistics";
import { formatPlace, STAGE_TYPE_NAMES } from "../../../format";
import { NotFoundPage } from "../../not-found/NotFoundPage";
import { BarList } from "../charts/BarList";
import { ChartCard } from "../charts/ChartCard";
import { FinishPlaces } from "../charts/FinishPlaces";
import { KindMark } from "../charts/KindMark";
import { LineChart } from "../charts/LineChart";
import { Jersey } from "../Jersey";
import { formatCount } from "../numbers";
import { SeasonRiderLink } from "../SeasonLinks";
import { SketchHeader } from "../SketchHeader";
import { SEASON, type StageType } from "../season/calendar";
import { RACES } from "../season/season";
import { average, runningTotals } from "../season/seasonPoints";
import { TEAM_STATISTICS, type TeamStatistics } from "../season/teamStatistics";
import { SquadPlaces } from "./SquadPlaces";
import { TeamRaces } from "./TeamRaces";

const STAGE_TYPES: StageType[] = ["flat", "hilly", "mountain"];

const AVERAGE_POINTS_BY_RACE = RACES.map(
  (_, index) => average(TEAM_STATISTICS.map((one) => one.pointsByRace[index] ?? 0)) ?? 0,
);

export function TeamPage() {
  const { teamId } = useParams();
  const statistics = TEAM_STATISTICS.find(({ team }) => team.id === teamId);
  return statistics ? <TeamSeason statistics={statistics} /> : <NotFoundPage />;
}

function TeamSeason({ statistics }: { statistics: TeamStatistics }) {
  const { team, riders, rank, points } = statistics;

  return (
    <>
      <SketchHeader
        back={{ to: "/post-mvp/teams", title: "Teams" }}
        title={team.name}
        text={
          <span className="flex items-center gap-2">
            <Flag country={team.country} alt="" />
            {team.country.name}
          </span>
        }
        note={`Made-up season ${SEASON}`}
        picture={
          <Jersey team={team.name} bib={riders[0]?.rider.bib ?? 0} size="size-20 sm:size-24" />
        }
        facts={[
          { title: `Of ${TEAM_STATISTICS.length} teams`, value: formatPlace(rank) },
          { title: "Season points", value: formatCount(points) },
          { title: "Stage wins", value: String(statistics.stageWins) },
        ]}
      />
      <Statistics
        items={[
          ["Races won", statistics.racesWon],
          ["Podiums on stages", statistics.podiums],
          ["Riders with points", `${riders.filter((one) => one.points > 0).length} of ${riders.length}`],
        ]}
      />
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <PointsGrowth statistics={statistics} />
        <TopTens statistics={statistics} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <PointsByRider statistics={statistics} />
        <FinishPlaces finishes={riders.flatMap(({ finishes }) => finishes)} />
      </div>
      <SquadPlaces riders={riders} />
      <TeamRaces races={statistics.races} />
    </>
  );
}

function PointsGrowth({ statistics }: { statistics: TeamStatistics }) {
  const totals = runningTotals(statistics.pointsByRace);
  const usual = runningTotals(AVERAGE_POINTS_BY_RACE);

  return (
    <ChartCard
      className="lg:col-span-2"
      title="How the points grew"
      text="Season points after every race, next to the average of all teams."
      data={{
        titles: ["After", statistics.team.name, "Average of all teams"],
        rows: RACES.map(({ name }, index) => [
          name,
          totals[index] ?? 0,
          Math.round(usual[index] ?? 0),
        ]),
      }}
    >
      <LineChart
        label="Season points. The arrow keys move between the races."
        columns={RACES.map(({ name, shortName }) => ({ label: shortName, name: `After ${name}` }))}
        main={{ name: statistics.team.name, values: totals }}
        other={{ name: "Average of all teams", values: usual }}
        formatValue={(value) => formatCount(Math.round(value))}
      />
    </ChartCard>
  );
}

function PointsByRider({ statistics: { riders, points } }: { statistics: TeamStatistics }) {
  return (
    <ChartCard
      title="Who brought the points"
      text="Season points of every rider of the team."
      data={{
        titles: ["Rider", "Points", "Share"],
        rows: riders.map((one) => [
          one.rider.name,
          one.points,
          `${Math.round((one.points / points) * 100)}%`,
        ]),
      }}
    >
      <BarList
        highest={riders[0]?.points ?? 0}
        bars={riders.map((one) => ({
          id: one.rider.id,
          name: <SeasonRiderLink rider={one.rider} />,
          value: one.points,
          text: String(one.points),
        }))}
      />
    </ChartCard>
  );
}

function TopTens({ statistics: { topTensByType } }: { statistics: TeamStatistics }) {
  const highest = Math.max(
    ...TEAM_STATISTICS.flatMap((one) => STAGE_TYPES.map((type) => one.topTensByType[type])),
  );
  const usualFor = (type: StageType) =>
    average(TEAM_STATISTICS.map((one) => one.topTensByType[type])) ?? 0;

  return (
    <ChartCard
      title="Where the team is at home"
      text="Finishes in the first ten, by the kind of stage."
      data={{
        titles: ["Stages", "First ten", "Average team"],
        rows: STAGE_TYPES.map((type) => [
          STAGE_TYPE_NAMES[type],
          topTensByType[type],
          usualFor(type).toFixed(1),
        ]),
      }}
    >
      <BarList
        highest={highest}
        usualName="The average team"
        bars={STAGE_TYPES.map((type) => ({
          id: type,
          name: (
            <span className="flex items-center gap-2">
              <KindMark type={type} />
              {STAGE_TYPE_NAMES[type]}
            </span>
          ),
          value: topTensByType[type],
          text: String(topTensByType[type]),
          usual: usualFor(type),
        }))}
      />
    </ChartCard>
  );
}
