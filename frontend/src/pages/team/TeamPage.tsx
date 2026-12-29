import { useParams } from "react-router";

import { useTeam } from "../../api/profiles";
import { FavouriteButton } from "../../components/FavouriteButton";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { RiderLink } from "../../components/ProfileLinks";
import { ProfileRace } from "../../components/ProfileRace";
import { Statistics } from "../../components/Statistics";
import { TeamResult } from "../../components/TeamResult";
import { RIDER_TYPE_NAMES } from "../../format";

export function TeamPage() {
  const { teamId = "" } = useParams();
  const team = useTeam(teamId);

  if (team.isPending) {
    return <LoadingMessage>Loading the team…</LoadingMessage>;
  }
  if (team.isLoadingError) {
    return <ErrorMessage error={team.error} />;
  }
  const { name, riders, races } = team.data;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold">{name}</h1>
        <FavouriteButton kind="team" id={team.data.id} />
      </div>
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
