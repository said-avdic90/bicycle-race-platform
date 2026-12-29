import { Link, useParams } from "react-router";

import { type RiderDetails, useRider } from "../../api/profiles";
import { FavouriteButton } from "../../components/FavouriteButton";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { TeamLink } from "../../components/ProfileLinks";
import { ProfileRace } from "../../components/ProfileRace";
import { describeRiderRace } from "../../components/describeRiderRace";
import { ResultTable } from "../../components/ResultTable";
import { Statistics } from "../../components/Statistics";
import { formatDate, formatGap, RESULT_STATUS_NAMES, RIDER_TYPE_NAMES } from "../../format";

type RiderRace = RiderDetails["races"][number];

export function RiderPage() {
  const { riderId = "" } = useParams();
  const rider = useRider(riderId);

  if (rider.isPending) {
    return <LoadingMessage>Loading the rider…</LoadingMessage>;
  }
  if (rider.isLoadingError) {
    return <ErrorMessage error={rider.error} />;
  }
  const { name, type, team, birth_date: birthDate, races } = rider.data;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">{name}</h1>
        <FavouriteButton kind="rider" id={rider.data.id} />
      </div>
      <p className="mt-1">{team ? <TeamLink {...team} /> : "Without a team"}</p>
      <p className="text-slate-600">
        {RIDER_TYPE_NAMES[type]}, born {formatDate(birthDate)}
      </p>
      <Statistics
        items={[
          ["Stage wins", rider.data.stage_wins],
          ["Best place on a stage", rider.data.best_stage_place],
          ["Races finished", rider.data.races_finished],
        ]}
      />
      <h2 className="mt-8 mb-3 text-xl font-semibold">Races</h2>
      {races.length === 0 ? (
        <EmptyMessage>This rider is not in any race yet.</EmptyMessage>
      ) : (
        <ul className="grid gap-4">
          {races.map((race) => (
            <ProfileRace key={race.edition.id} edition={race.edition}>
              <p>
                {describeRiderRace(race)}
                {race.team.id !== team?.id && (
                  <span className="block text-sm text-slate-600">Rode for {race.team.name}</span>
                )}
              </p>
              {race.edition.type === "multi_stage" && race.stages.length > 0 && (
                <StageResults race={race} />
              )}
            </ProfileRace>
          ))}
        </ul>
      )}
    </>
  );
}

function StageResults({ race }: { race: RiderRace }) {
  return (
    <div className="mt-3">
      <ResultTable
        caption={`Stage results in ${race.edition.name}`}
        nameTitle="Stage"
        valueTitles={["Gap"]}
        rows={race.stages}
      >
        {(stage) => ({
          key: stage.stage_id,
          position: stage.position ?? "–",
          name: (
            <Link to={`/stages/${stage.stage_id}`} className="profile-link">
              Stage {stage.stage_number}
            </Link>
          ),
          values: [
            stage.gap_seconds === null
              ? RESULT_STATUS_NAMES[stage.status]
              : formatGap(stage.gap_seconds),
          ],
        })}
      </ResultTable>
    </div>
  );
}
