import type { EntrySummary } from "../../api/races";
import type { Team } from "../../api/raceSetup";

const MAX_RIDERS = 8;

export interface NewRiders {
  /** Teams with at least one rider to add. */
  teams: { id: number; name: string; ridersToAdd: number }[];
  riders: { id: number; name: string; teamName: string }[];
}

/**
 * Teams and riders that are not on the start list yet and whose name contains the text.
 * Without a text there are all teams, but no single riders.
 */
export function findNewRiders(teams: Team[], startList: EntrySummary[], text: string): NewRiders {
  const wanted = text.trim().toLowerCase();
  const matches = ({ name }: { name: string }) => name.toLowerCase().includes(wanted);
  const entered = new Set(startList.map((entry) => entry.rider_id));
  const newRiders = teams.flatMap((team) =>
    team.riders
      .filter((rider) => !entered.has(rider.id))
      .map((rider) => ({ id: rider.id, name: rider.name, teamId: team.id, teamName: team.name })),
  );

  return {
    teams: teams
      .map((team) => ({
        id: team.id,
        name: team.name,
        ridersToAdd: newRiders.filter((rider) => rider.teamId === team.id).length,
      }))
      .filter((team) => team.ridersToAdd > 0 && matches(team)),
    riders: wanted === "" ? [] : newRiders.filter(matches).slice(0, MAX_RIDERS),
  };
}
