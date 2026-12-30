import type { StageType } from "./calendar";
import { type Rider, RIDERS } from "./people";
import { type Placing, RACES, type SeasonRace, type SeasonStage } from "./season";
import { average, pointsOf, sum } from "./seasonPoints";

export interface StageFinish {
  race: SeasonRace;
  stage: SeasonStage;
  /** Nothing for a rider who abandoned on this stage. */
  placing: Placing | null;
}

export interface RiderRace {
  race: SeasonRace;
  /** Nothing for a rider who abandoned the race. */
  placing: Placing | null;
  finishes: StageFinish[];
  points: number;
}

/** How a rider does on one kind of road: from 0, always last, to 100, always first. */
export type Skill = StageType | "sprint" | "climb";
export type Skills = Record<Skill, number | null>;

export interface RiderStatistics {
  rider: Rider;
  /** The place in the ranking of the season. */
  rank: number;
  points: number;
  /** In the order of the calendar, with zero for a race without this rider. */
  pointsByRace: number[];
  races: RiderRace[];
  finishes: StageFinish[];
  racesWon: number;
  stageWins: number;
  podiums: number;
  topTens: number;
  averagePlace: number | null;
  distanceKm: number;
  skills: Skills;
}

export const SKILL_NAMES: Record<Skill, string> = {
  flat: "Flat stages",
  hilly: "Hilly stages",
  mountain: "Mountain stages",
  sprint: "Sprints on the way",
  climb: "Climbs on the way",
};

/** Which part of the field stayed behind the rider, in percent. */
function shareBeaten(place: number, count: number): number {
  return count > 1 ? ((count - place) / (count - 1)) * 100 : 100;
}

function racesOf(rider: Rider): RiderRace[] {
  return RACES.filter(({ starters }) => starters.includes(rider)).map((race) => ({
    race,
    placing: race.result.find((placing) => placing.rider === rider) ?? null,
    finishes: race.stages.flatMap((stage) => {
      const placing = stage.finishers.find((one) => one.rider === rider) ?? null;
      return placing || stage.abandoned.includes(rider) ? [{ race, stage, placing }] : [];
    }),
    points: pointsOf(rider, race),
  }));
}

function skillsOf(rider: Rider, finishes: StageFinish[]): Skills {
  const onStages = (type: StageType) =>
    average(
      finishes.flatMap(({ stage, placing }) =>
        stage.type === type && placing ? [shareBeaten(placing.place, stage.finishers.length)] : [],
      ),
    );
  const onTheWay = (kind: "sprint" | "climb") =>
    average(
      finishes.flatMap(({ stage }) =>
        stage.waypointOrders
          .filter((order, index) => stage.waypoints[index]?.kind === kind && order.includes(rider))
          .map((order) => shareBeaten(order.indexOf(rider) + 1, order.length)),
      ),
    );

  return {
    flat: onStages("flat"),
    hilly: onStages("hilly"),
    mountain: onStages("mountain"),
    sprint: onTheWay("sprint"),
    climb: onTheWay("climb"),
  };
}

function statisticsOf(rider: Rider): Omit<RiderStatistics, "rank"> {
  const races = racesOf(rider);
  const finishes = races.flatMap((race) => race.finishes);
  const places = finishes.flatMap(({ placing }) => (placing ? [placing.place] : []));
  const pointsByRace = RACES.map((race) => races.find((one) => one.race === race)?.points ?? 0);

  return {
    rider,
    points: sum(pointsByRace),
    pointsByRace,
    races,
    finishes,
    racesWon: races.filter(({ placing }) => placing?.place === 1).length,
    stageWins: places.filter((place) => place === 1).length,
    podiums: places.filter((place) => place <= 3).length,
    topTens: places.filter((place) => place <= 10).length,
    averagePlace: average(places),
    // Without the stages on which the rider abandoned, because nobody knows where to stop counting.
    distanceKm: sum(finishes.flatMap(({ stage, placing }) => (placing ? [stage.distance_km] : []))),
    skills: skillsOf(rider, finishes),
  };
}

/** Everyone, from the best of the season to the last. */
export const RIDER_STATISTICS: RiderStatistics[] = RIDERS.map(statisticsOf)
  .sort((a, b) => b.points - a.points || b.stageWins - a.stageWins || b.topTens - a.topTens)
  .map((statistics, index) => ({ ...statistics, rank: index + 1 }));

export function averageSkill(riders: RiderStatistics[], skill: Skill): number | null {
  return average(riders.flatMap(({ skills }) => skills[skill] ?? []));
}

export interface Duel {
  /** Stages which both of them finished. */
  together: number;
  ahead: number;
}

/** How often one rider finished ahead of the other on the same stage. */
export function duel(one: RiderStatistics, other: RiderStatistics): Duel {
  const placesOfOther = new Map(
    other.finishes.flatMap(({ stage, placing }) => (placing ? [[stage, placing.place]] : [])),
  );
  const pairs = one.finishes.flatMap(({ stage, placing }) => {
    const placeOfOther = placesOfOther.get(stage);
    return placing && placeOfOther ? [placing.place < placeOfOther] : [];
  });
  return { together: pairs.length, ahead: pairs.filter(Boolean).length };
}
