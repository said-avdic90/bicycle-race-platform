import { useParams } from "react-router";

import { Flag } from "../../../components/Flag";
import { Statistics } from "../../../components/Statistics";
import { formatPlace, RIDER_TYPE_NAMES } from "../../../format";
import { NotFoundPage } from "../../not-found/NotFoundPage";
import { FinishPlaces } from "../charts/FinishPlaces";
import { Jersey } from "../Jersey";
import { formatCount } from "../numbers";
import { SeasonTeamLink } from "../SeasonLinks";
import { SketchHeader } from "../SketchHeader";
import { SEASON } from "../season/calendar";
import { RIDER_STATISTICS, type RiderStatistics } from "../season/riderStatistics";
import { CareerChart, RiderSkills } from "./RiderCharts";
import { HeadToHead } from "./HeadToHead";
import { RiderRaces } from "./RiderRaces";
import { SeasonPlaces } from "./SeasonPlaces";

export function RiderPage() {
  const { riderId } = useParams();
  const statistics = RIDER_STATISTICS.find(({ rider }) => rider.id === riderId);
  // With a key, so that the comparison starts again for another rider.
  return statistics ? <RiderSeason key={riderId} statistics={statistics} /> : <NotFoundPage />;
}

function RiderSeason({ statistics }: { statistics: RiderStatistics }) {
  const { rider, rank, points, stageWins, averagePlace } = statistics;

  return (
    <>
      <SketchHeader
        back={{ to: "/post-mvp/riders", title: "Riders" }}
        title={rider.name}
        text={
          <>
            <p className="flex items-center gap-2">
              <Flag country={rider.country} alt={rider.country.name} />
              <SeasonTeamLink team={rider.team} />
            </p>
            <p className="mt-1 text-sm">
              {RIDER_TYPE_NAMES[rider.type]}, professional since {rider.professionalSince}
              <br />
              {rider.age} years · {rider.heightCm} cm · {rider.weightKg} kg
            </p>
          </>
        }
        note={`Made-up season ${SEASON}`}
        picture={<Jersey team={rider.team.name} bib={rider.bib} size="size-20 sm:size-24" />}
        facts={[
          { title: `Of ${RIDER_STATISTICS.length} riders`, value: formatPlace(rank) },
          { title: "Season points", value: String(points) },
          { title: "Stage wins", value: String(stageWins) },
        ]}
      />
      <Statistics
        items={[
          ["In the first ten", statistics.topTens],
          ["Average place", averagePlace?.toFixed(1) ?? null],
          ["Kilometres raced", formatCount(Math.round(statistics.distanceKm))],
        ]}
      />
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <SeasonPlaces statistics={statistics} />
        <RiderSkills statistics={statistics} />
        <FinishPlaces finishes={statistics.finishes} />
        <HeadToHead statistics={statistics} />
        <CareerChart statistics={statistics} />
      </div>
      <RiderRaces races={statistics.races} />
    </>
  );
}
