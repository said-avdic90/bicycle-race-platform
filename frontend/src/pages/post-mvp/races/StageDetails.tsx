import { useState } from "react";

import { Icon } from "../../../components/Icon";
import { StageProfile } from "../../../components/StageProfile";
import { formatGap, formatStage, formatTime, formatWaypoint } from "../../../format";
import { ChartCard } from "../charts/ChartCard";
import { ColumnChart } from "../charts/ColumnChart";
import { KindMark } from "../charts/KindMark";
import { SeasonRiderLink } from "../SeasonLinks";
import { gapBands, stageSpeed } from "../season/raceStatistics";
import type { SeasonRace, SeasonStage } from "../season/season";

const ROWS = 10;

/** One stage at a time: the course, the result, and how the field came home. */
export function StageDetails({ race }: { race: SeasonRace }) {
  const [number, setNumber] = useState(1);
  const stage = race.stages.find((one) => one.number === number);

  return (
    <section aria-labelledby="stage" className="mt-8">
      <h2 id="stage" className="mb-3 text-xl font-semibold">
        {race.type === "one_day" ? "The race" : "Stage by stage"}
      </h2>
      {race.stages.length > 1 && (
        <div role="group" aria-label="Stage" className="mb-4 flex flex-wrap gap-2">
          {race.stages.map((one) => (
            <button
              key={one.number}
              type="button"
              className="button-choice"
              aria-pressed={one.number === number}
              onClick={() => setNumber(one.number)}
            >
              <KindMark type={one.type} />
              Stage {one.number}
            </button>
          ))}
        </div>
      )}
      {stage && (
        <div className="grid items-start gap-4 lg:grid-cols-[3fr_2fr]">
          <div className="grid gap-4">
            <Course stage={stage} />
            <FieldAtFinish stage={stage} />
          </div>
          <StageTopTen stage={stage} />
        </div>
      )}
    </section>
  );
}

function Course({ stage }: { stage: SeasonStage }) {
  return (
    <div className="card overflow-hidden">
      <div className="px-4 pt-4 sm:px-5 sm:pt-5">
        <h3 className="flex items-center gap-2 font-semibold">
          <KindMark type={stage.type} />
          {formatStage(stage)}
        </h3>
        <p className="mt-0.5 text-sm text-muted">
          Winner’s time {formatTime(stage.winnerSeconds)}, {stageSpeed(stage).toFixed(1)} km/h on
          average
        </p>
      </div>
      <StageProfile
        stage={stage}
        waypoints={stage.waypoints}
        kilometre={stage.distance_km}
        background="light"
      />
      <ul className="divide-y divide-line border-t border-line text-sm">
        {stage.waypoints.map((waypoint, index) => {
          const first = stage.waypointOrders[index]?.[0];
          return (
            <li key={waypoint.id} className="flex items-center gap-2 px-4 py-2 sm:px-5">
              <Icon name={waypoint.kind} />
              <span className="min-w-0 flex-1">
                {formatWaypoint(waypoint)}
                <span className="whitespace-nowrap text-muted"> · km {waypoint.kilometre}</span>
              </span>
              {first && <SeasonRiderLink rider={first} />}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FieldAtFinish({ stage }: { stage: SeasonStage }) {
  const bands = gapBands(stage.finishers);

  return (
    <ChartCard
      title="How the field came home"
      text="Riders by their time behind the winner."
      data={{
        titles: ["Behind the winner", "Riders"],
        rows: bands.map(({ name, count }) => [name, count]),
      }}
    >
      <ColumnChart columns={bands.map(({ name, count }) => ({ label: name, value: count }))} />
    </ChartCard>
  );
}

function StageTopTen({ stage }: { stage: SeasonStage }) {
  return (
    <div className="card overflow-hidden">
      <h3 className="px-4 pt-4 pb-2 font-semibold">Result</h3>
      <ol className="divide-y divide-line border-t border-line text-sm">
        {stage.finishers.slice(0, ROWS).map(({ rider, place, gapSeconds }) => (
          <li key={rider.id} className="flex items-baseline gap-3 px-4 py-2">
            <span className="w-5 text-right text-muted tabular-nums">{place}</span>
            <span className="min-w-0 flex-1">
              <SeasonRiderLink rider={rider} />
              <span className="block text-muted">{rider.team.name}</span>
            </span>
            <span className="tabular-nums">
              {place === 1 ? formatTime(stage.winnerSeconds) : formatGap(gapSeconds)}
            </span>
          </li>
        ))}
      </ol>
      {stage.abandoned.length > 0 && (
        <p className="border-t border-line px-4 py-3 text-sm text-muted">
          Did not finish: {stage.abandoned.map(({ name }) => name).join(", ")}
        </p>
      )}
    </div>
  );
}
