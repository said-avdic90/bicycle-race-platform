import { Link } from "react-router";

import type { Rider, Team } from "./season/people";
import type { SeasonRace } from "./season/season";

export function SeasonRiderLink({ rider }: { rider: Rider }) {
  return (
    <Link to={`/post-mvp/riders/${rider.id}`} className="name-link">
      {rider.name}
    </Link>
  );
}

export function SeasonTeamLink({ team }: { team: Team }) {
  return (
    <Link to={`/post-mvp/teams/${team.id}`} className="name-link">
      {team.name}
    </Link>
  );
}

export function SeasonRaceLink({ race }: { race: Pick<SeasonRace, "id" | "name"> }) {
  return (
    <Link to={`/post-mvp/races/${race.id}`} className="name-link">
      {race.name}
    </Link>
  );
}
