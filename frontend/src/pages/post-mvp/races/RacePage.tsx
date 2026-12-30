import { useState } from "react";
import { useParams } from "react-router";

import { Statistics } from "../../../components/Statistics";
import { countStages, formatDateRange, formatGap, formatPlace, RACE_TYPE_NAMES } from "../../../format";
import { NotFoundPage } from "../../not-found/NotFoundPage";
import { BarList } from "../charts/BarList";
import { ChartCard } from "../charts/ChartCard";
import { OrderChart } from "../charts/OrderChart";
import { SeasonTeamLink } from "../SeasonLinks";
import { SketchHeader } from "../SketchHeader";
import { orderAmong, RACE_STATISTICS, type RaceStatistics, teamPointsIn } from "../season/raceStatistics";
import type { SeasonRace } from "../season/season";
import { EarlierWinners } from "./EarlierWinners";
import { RacePodium } from "./RacePodium";
import { StageDetails } from "./StageDetails";
import { Standings } from "./Standings";
import { TimeLost } from "./TimeLost";

const TOP_COUNT = 10;

export function RacePage() {
  const { raceId } = useParams();
  const statistics = RACE_STATISTICS.find(({ race }) => race.id === raceId);
  // With a key, so that another race starts with its own winner and first stage.
  return statistics ? <RaceSeason key={raceId} statistics={statistics} /> : <NotFoundPage />;
}

function RaceSeason({ statistics }: { statistics: RaceStatistics }) {
  const { race, distanceKm, averageSpeed, marginSeconds } = statistics;
  const isMultiStage = race.type === "multi_stage";

  return (
    <>
      <SketchHeader
        back={{ to: "/post-mvp/races", title: "Races" }}
        title={race.name}
        text={formatDateRange(race.start, race.end)}
        note={`${isMultiStage ? countStages(race.stages.length) : RACE_TYPE_NAMES.one_day} of a made-up season`}
        facts={[
          { title: "Kilometres", value: String(distanceKm) },
          { title: "Winner’s km/h", value: averageSpeed.toFixed(1) },
          { title: `Of ${race.starters.length} finished`, value: String(race.result.length) },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <RacePodium placings={race.result.slice(0, 3)} />
        <EarlierWinners race={race} />
      </div>
      <Statistics
        items={[
          ["Winner to second", marginSeconds === 0 ? "0:00" : formatGap(marginSeconds)],
          ["Climbs", statistics.climbCount],
          isMultiStage
            ? ["Riders who led", statistics.leaderCount]
            : ["Riders with the winner", countWithWinner(race)],
        ]}
      />
      {isMultiStage && (
        <>
          <TopTenOrder race={race} />
          <TimeLost race={race} />
        </>
      )}
      <StageDetails race={race} />
      {isMultiStage && <Standings race={race} />}
      <TeamPoints race={race} />
    </>
  );
}

function countWithWinner({ result }: SeasonRace): number {
  return result.filter(({ place, gapSeconds }) => place > 1 && gapSeconds === 0).length;
}

function TopTenOrder({ race }: { race: SeasonRace }) {
  const topTen = race.result.slice(0, TOP_COUNT).map(({ rider }) => rider);
  const [chosenId, setChosenId] = useState(topTen[0]?.id ?? "");
  const orders = orderAmong(topTen, race.stages);
  const rows = topTen.map((rider) => ({
    id: rider.id,
    name: rider.name,
    places: orders.get(rider) ?? [],
    details: race.stages.map(({ general }) => {
      const placing = general.find((one) => one.rider === rider);
      return placing ? `${formatPlace(placing.place)} overall, ${formatGap(placing.gapSeconds)}` : "";
    }),
  }));

  return (
    <ChartCard
      className="mt-4"
      title="How the first ten took shape"
      text="Their order after every stage, only among these ten. Choose a rider to follow."
      data={{
        titles: ["Rider", ...race.stages.map(({ number }) => `Stage ${number}`)],
        rows: rows.map(({ name, details }) => [name, ...details]),
      }}
    >
      <OrderChart
        label="The order of the first ten. The arrow keys move between the stages."
        columns={race.stages.map(({ number }) => ({
          label: `Stage ${number}`,
          name: `After stage ${number}`,
        }))}
        rows={rows}
        chosenId={chosenId}
        onChoose={setChosenId}
      />
    </ChartCard>
  );
}

function TeamPoints({ race }: { race: SeasonRace }) {
  const teams = teamPointsIn(race);

  return (
    <ChartCard
      className="mt-4"
      title="What the teams took home"
      text="Season points from this race, for all riders of a team together."
      data={{ titles: ["Team", "Points"], rows: teams.map(({ team, points }) => [team.name, points]) }}
    >
      <BarList
        highest={teams[0]?.points ?? 0}
        bars={teams.map(({ team, points }) => ({
          id: team.id,
          name: <SeasonTeamLink team={team} />,
          value: points,
          text: String(points),
        }))}
      />
    </ChartCard>
  );
}
