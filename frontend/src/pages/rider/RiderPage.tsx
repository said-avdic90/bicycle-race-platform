import { useParams } from "react-router";

import { useRider } from "../../api/profiles";
import { describeRiderRace } from "../../components/describeRiderRace";
import { FavouriteButton } from "../../components/FavouriteButton";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { ProfileHeader } from "../../components/ProfileHeader";
import { TeamLink } from "../../components/ProfileLinks";
import { ProfileRace } from "../../components/ProfileRace";
import { StageTiles } from "../../components/StageTiles";
import { Statistics } from "../../components/Statistics";
import { formatDate, formatPlace, RIDER_TYPE_NAMES } from "../../format";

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
  const { best_stage_place: bestStagePlace } = rider.data;
  return (
    <>
      <ProfileHeader
        name={name}
        picture="rider"
        country={rider.data.country}
        action={<FavouriteButton kind="rider" id={rider.data.id} />}
      >
        <p className="mt-1 font-medium">{team ? <TeamLink {...team} /> : "Without a team"}</p>
        <p className="mt-1 text-white/75">
          {RIDER_TYPE_NAMES[type]} · Born {formatDate(birthDate)}
        </p>
      </ProfileHeader>
      <Statistics
        items={[
          ["Stage wins", rider.data.stage_wins],
          ["Best place on a stage", bestStagePlace && formatPlace(bestStagePlace)],
          ["Races finished", rider.data.races_finished],
        ]}
      />
      <h2 className="mt-8 mb-3 text-xl font-semibold">Races</h2>
      {races.length === 0 ? (
        <EmptyMessage>This rider is not in any race yet.</EmptyMessage>
      ) : (
        <ul className="grid gap-4">
          {races.map((race) => (
            <ProfileRace
              key={race.edition.id}
              edition={race.edition}
              place={race.place}
              explanation={
                <>
                  <p>{describeRiderRace(race)}</p>
                  {race.team.id !== team?.id && (
                    <p className="text-muted">Rode for {race.team.name}</p>
                  )}
                </>
              }
            >
              {race.edition.type === "multi_stage" && race.stages.length > 0 && (
                <StageTiles
                  label={`Stage results in ${race.edition.name}`}
                  stages={race.stages}
                />
              )}
            </ProfileRace>
          ))}
        </ul>
      )}
    </>
  );
}
