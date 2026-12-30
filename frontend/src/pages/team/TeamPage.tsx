import { Link, useParams } from "react-router";

import { type TeamDetails, useTeam } from "../../api/profiles";
import { Avatar } from "../../components/Avatar";
import { FavouriteButton } from "../../components/FavouriteButton";
import { Flag } from "../../components/Flag";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { ProfileHeader } from "../../components/ProfileHeader";
import { ProfileRace } from "../../components/ProfileRace";
import { Statistics } from "../../components/Statistics";
import { TeamResult } from "../../components/TeamResult";
import { countRiders, formatPlace, RIDER_TYPE_NAMES } from "../../format";

export function TeamPage() {
  const { teamId = "" } = useParams();
  const team = useTeam(teamId);

  if (team.isPending) {
    return <LoadingMessage>Loading the team…</LoadingMessage>;
  }
  if (team.isLoadingError) {
    return <ErrorMessage error={team.error} />;
  }
  const { name, riders, races, best_stage_place: bestStagePlace } = team.data;
  return (
    <>
      <ProfileHeader
        name={name}
        picture="team"
        country={team.data.country}
        action={<FavouriteButton kind="team" id={team.data.id} />}
      >
        <p className="mt-1 text-white/75">Team · {countRiders(riders.length)}</p>
      </ProfileHeader>
      <Statistics
        items={[
          ["Stage wins", team.data.stage_wins],
          ["Best place on a stage", bestStagePlace && formatPlace(bestStagePlace)],
        ]}
      />
      <h2 className="mt-8 mb-3 text-xl font-semibold">Riders</h2>
      {riders.length === 0 ? (
        <EmptyMessage>This team has no riders.</EmptyMessage>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {riders.map((rider) => (
            <TeamRider key={rider.id} rider={rider} />
          ))}
        </ul>
      )}
      <h2 className="mt-8 mb-3 text-xl font-semibold">Races</h2>
      {races.length === 0 ? (
        <EmptyMessage>This team is not in any race yet.</EmptyMessage>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {races.map((race) => (
            <ProfileRace
              key={race.edition.id}
              edition={race.edition}
              place={race.place}
              explanation={<TeamResult race={race} />}
            />
          ))}
        </ul>
      )}
    </>
  );
}

function TeamRider({ rider }: { rider: TeamDetails["riders"][number] }) {
  return (
    <li className="card relative flex items-center gap-3 p-3 transition-colors hover:border-control">
      <Avatar
        name={rider.name}
        className="size-10 rounded-full bg-primary-soft text-sm text-primary"
      />
      <div className="leading-tight">
        {/* The link covers the whole card. */}
        <Link to={`/riders/${rider.id}`} className="font-medium after:absolute after:inset-0">
          {rider.name}
        </Link>
        <p className="text-sm text-muted">{RIDER_TYPE_NAMES[rider.type]}</p>
      </div>
      <span className="ml-auto">
        <Flag country={rider.country} alt={rider.country.name} />
      </span>
    </li>
  );
}
