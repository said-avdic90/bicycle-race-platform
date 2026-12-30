import type { Standings } from "../../api/races";
import { countPoints, formatTime } from "../../format";

export type Classification = Exclude<keyof Standings, "after_stage">;

export const CLASSIFICATIONS: Record<Classification, { title: string; explanation: string }> = {
  general: {
    title: "General",
    explanation: "Total time minus time bonuses. The lowest time leads.",
  },
  points: {
    title: "Points",
    explanation: "Points at the finish and at sprints. The most points lead.",
  },
  mountains: {
    title: "Mountains",
    explanation: "Points at climbs. The most points lead.",
  },
  youth: {
    title: "Youth",
    explanation: "The general classification for riders who turn 25 or less this year.",
  },
  team: {
    title: "Team",
    explanation: "The three best times of each team on every stage. The lowest time leads.",
  },
};

export function isClassification(value: string | null): value is Classification {
  return value !== null && Object.hasOwn(CLASSIFICATIONS, value);
}

/** Who wears the jersey, and the time or the points that earned it. */
export function findLeader(standings: Standings, classification: Classification) {
  switch (classification) {
    case "general":
    case "youth": {
      const [first] = standings[classification];
      return first && { name: first.entry.rider_name, value: formatTime(first.time_seconds) };
    }
    case "points":
    case "mountains": {
      const [first] = standings[classification];
      return first && { name: first.entry.rider_name, value: countPoints(first.points) };
    }
    case "team": {
      const [first] = standings.team;
      return first && { name: first.team_name, value: formatTime(first.time_seconds) };
    }
  }
}
