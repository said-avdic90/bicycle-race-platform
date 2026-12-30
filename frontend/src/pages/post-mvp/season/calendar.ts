import type { EditionSummary, StageSummary, WaypointSummary } from "../../../api/races";

export type StageType = StageSummary["type"];

export interface Course {
  type: StageType;
  distance_km: number;
  waypoints: WaypointSummary[];
}

export interface CalendarRace {
  id: string;
  name: string;
  /** Where there is little room, for example under a chart. */
  shortName: string;
  type: EditionSummary["type"];
  start: string;
  end: string;
  stages: Course[];
}

type Climb = [kilometre: number, category: 1 | 2 | 3];

function course(type: StageType, distanceKm: number, sprints: number[], climbs: Climb[]): Course {
  const waypoints = [
    ...sprints.map((kilometre) => ({ kind: "sprint" as const, category: null, kilometre })),
    ...climbs.map(([kilometre, category]) => ({ kind: "climb" as const, category, kilometre })),
  ];
  return {
    type,
    distance_km: distanceKm,
    waypoints: waypoints
      .sort((a, b) => a.kilometre - b.kilometre)
      .map((waypoint, index) => ({ ...waypoint, id: index + 1 })),
  };
}

export const SEASON = 2025;

/** The made-up races of the season, in the order they were ridden. */
export const CALENDAR: CalendarRace[] = [
  {
    id: "valley-opener",
    name: "Valley Opener",
    shortName: "Opener",
    type: "one_day",
    start: "2025-03-08",
    end: "2025-03-08",
    stages: [course("flat", 162, [58, 121], [[84.5, 3]])],
  },
  {
    id: "stone-bridge-classic",
    name: "Stone Bridge Classic",
    shortName: "Bridge",
    type: "one_day",
    start: "2025-03-23",
    end: "2025-03-23",
    stages: [course("hilly", 187.5, [66], [[92, 3], [138.5, 2], [171, 2]])],
  },
  {
    id: "tour-of-the-valleys",
    name: "Tour of the Valleys",
    shortName: "Valleys",
    type: "multi_stage",
    start: "2025-04-10",
    end: "2025-04-13",
    stages: [
      course("flat", 148, [61, 117], []),
      course("hilly", 163.5, [44], [[79, 3], [121, 2], [152.5, 3]]),
      course("mountain", 139, [32.5], [[74, 2], [128, 1]]),
      course("flat", 126, [52, 98], [[71.5, 3]]),
    ],
  },
  {
    id: "hill-classic",
    name: "Hill Classic",
    shortName: "Hill",
    type: "one_day",
    start: "2025-04-27",
    end: "2025-04-27",
    stages: [course("hilly", 196, [150], [[57, 3], [112.5, 2], [181, 2]])],
  },
  {
    id: "tour-of-the-rivers",
    name: "Tour of the Rivers",
    shortName: "Rivers",
    type: "multi_stage",
    start: "2025-05-13",
    end: "2025-05-18",
    stages: [
      course("flat", 152, [98, 131], [[61.5, 3]]),
      course("hilly", 168.5, [48], [[72.5, 3], [109, 2], [147.5, 2]]),
      course("mountain", 146, [35], [[58, 2], [97.5, 1], [139.5, 1]]),
      course("flat", 171, [64, 142], [[88, 3]]),
      course("mountain", 138.5, [28.5], [[51, 2], [84, 1], [131, 1]]),
      course("flat", 118, [55, 90], []),
    ],
  },
  {
    id: "coast-classic",
    name: "Coast Classic",
    shortName: "Coast",
    type: "one_day",
    start: "2025-06-08",
    end: "2025-06-08",
    stages: [course("flat", 187.5, [74, 160], [[120.5, 3]])],
  },
  {
    id: "high-peaks-tour",
    name: "High Peaks Tour",
    shortName: "Peaks",
    type: "multi_stage",
    start: "2025-07-02",
    end: "2025-07-06",
    stages: [
      course("hilly", 154, [47], [[88, 3], [133, 2]]),
      course("mountain", 141.5, [29], [[63, 2], [133.5, 1]]),
      course("flat", 166, [71, 139], [[104, 3]]),
      course("mountain", 128.5, [22], [[48, 1], [86, 2], [122.5, 1]]),
      course("hilly", 119, [38.5], [[67, 2], [101, 2]]),
    ],
  },
  {
    id: "tour-of-the-lakes",
    name: "Tour of the Lakes",
    shortName: "Lakes",
    type: "multi_stage",
    start: "2025-08-07",
    end: "2025-08-10",
    stages: [
      course("flat", 144, [70, 115], []),
      course("hilly", 159.5, [], [[66, 3], [128, 2]]),
      course("mountain", 132, [40], [[76.5, 1], [124, 1]]),
      course("flat", 126.5, [83], []),
    ],
  },
  {
    id: "harvest-classic",
    name: "Harvest Classic",
    shortName: "Harvest",
    type: "one_day",
    start: "2025-09-07",
    end: "2025-09-07",
    stages: [course("hilly", 178, [59.5], [[97, 2], [141, 3], [163.5, 2]])],
  },
  {
    id: "autumn-summit",
    name: "Autumn Summit",
    shortName: "Summit",
    type: "one_day",
    start: "2025-10-04",
    end: "2025-10-04",
    stages: [course("mountain", 154, [41], [[78, 2], [115.5, 1], [146, 1]])],
  },
];
