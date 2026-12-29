import { useParams } from "react-router";

import { type TeamDetails, useTeam } from "../../api/profiles";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { RiderLink } from "../../components/ProfileLinks";
import { ProfileRace } from "../../components/ProfileRace";
import { Statistics } from "../../components/Statistics";
import { RIDER_TYPE_NAMES } from "../../format";

type TeamRace = TeamDetails["races"][number];

export function TeamPage() {
  const { teamId = "" } = useParams();
  const team = useTeam(teamId);

  if (team.isPending) {
    return <LoadingMessage>Loading the team…</LoadingMessage>;
  }
  if (team.isError) {
    return <ErrorMessage error={team.error} />;
  }
  const { name, riders, races } = team.data;
  return (
    <>
      <h1 className="text-3xl font-semibold">{name}</h1>
      <Statistics
        items={[
          ["Stage wins", team.data.stage_wins],
          ["Best place on a stage", team.data.best_stage_place],
        ]}
      />
      <h2 className="mt-8 mb-3 text-xl font-semibold">Riders</h2>
      {riders.length === 0 ? (
        <EmptyMessage>This team has no riders.</EmptyMessage>
      ) : (
        <ul className="grid gap-x-6 gap-y-2 rounded-lg border border-slate-200 bg-white p-4 sm:grid-cols-2">
          {riders.map((rider) => (
            <li key={rider.id} className="flex justify-between gap-3">
              <RiderLink id={rider.id} name={rider.name} />
              <span className="text-slate-600">{RIDER_TYPE_NAMES[rider.type]}</span>
            </li>
          ))}
        </ul>
      )}
      <h2 className="mt-8 mb-3 text-xl font-semibold">Races</h2>
      {races.length === 0 ? (
        <EmptyMessage>This team is not in any race yet.</EmptyMessage>
      ) : (
        <ul className="grid gap-4">
          {races.map((race) => (
            <ProfileRace key={race.edition.id} edition={race.edition}>
              <TeamResult race={race} />
            </ProfileRace>
          ))}
        </ul>
      )}
    </>
  );
}

function TeamResult({ race }: { race: TeamRace }) {
  if (race.after_stage === 0) {
    return <p>No official result yet</p>;
  }
  return (
    <>
      {race.edition.type === "multi_stage" && (
        <p>
          {race.place === null
            ? "No place in the team classification"
            : `Place ${race.place} in the team classification after stage ${race.after_stage}`}
        </p>
      )}
      {race.best_rider && (
        <p>
          Best rider: <RiderLink id={race.best_rider.rider_id} name={race.best_rider.rider_name} />,
          place {race.best_rider_place}
        </p>
      )}
    </>
  );
}
