import type { GroupKind } from "../../../api/races";
import { DISTANCE_KM } from "./course";

export interface Rider {
  bib: number;
  name: string;
  team: string;
}

export interface Group {
  kind: GroupKind;
  riders: Rider[];
  kilometre: number;
  gapSeconds: number;
  speedKmh: number;
}

export interface Waypoint {
  id: number;
  kind: "sprint" | "climb";
  category: number | null;
  kilometre: number;
}

export const RACE_NAME = "Coast Classic";

export const WAYPOINTS: Waypoint[] = [
  { id: 1, kind: "sprint", category: null, kilometre: 74 },
  { id: 2, kind: "climb", category: 3, kilometre: 120.5 },
  { id: 3, kind: "sprint", category: null, kilometre: 160 },
];

/** How much faster than a real race this one runs, so that the riders visibly move on the map. */
export const SPEED_UP = 20;

const TEAMS: [team: string, riders: string[]][] = [
  [
    "Team Aurora",
    [
      "Matteo Ferrand", "Ruben Castellane", "Jonas Lindqvist", "Tomas Varga",
      "Felix Brandauer", "Adrien Morvan", "Iker Zubiarra", "Nils Overgaard",
    ],
  ],
  [
    "Harbour Cycling",
    [
      "Callum Thorne", "Diego Salvatierra", "Bram Oosterling", "Luca Montefalco",
      "Emil Strandvik", "Pavel Dvorsky", "Owen Fairweather", "Mateusz Zielonka",
    ],
  ],
  [
    "Northwind",
    [
      "Henrik Solvang", "Andres Quintanar", "Stefan Albrechter", "Joris Daelmans",
      "Marek Sobotka", "Gonzalo Peralta", "Rasmus Lykke", "Thibault Marchelle",
    ],
  ],
  [
    "Granite Peak",
    [
      "Dario Bellandi", "Finn Achterberg", "Julen Etxarri", "Lukas Steinbacher",
      "Miguel Tavora", "Oscar Wennerholm", "Patrik Novotka", "Samuel Corrigan",
    ],
  ],
  [
    "Red Kite Racing",
    [
      "Toby Ashgrove", "Vincent Delacourt", "Xabier Olabarri", "Anton Rydell",
      "Bastien Lavergne", "Carlos Medrano", "Dominik Kesselring", "Erik Tofteland",
    ],
  ],
  [
    "Silverline",
    [
      "Fabio Montereale", "Gregor Pintar", "Hugo Beauvallon", "Ivan Petrovar",
      "Jakub Wisnia", "Kristian Aabye", "Leo Winterbourne", "Marco Vitalone",
    ],
  ],
  [
    "Ironbridge",
    [
      "Nicolas Arribal", "Otto Lindhagen", "Pedro Almansa", "Quentin Rousselet",
      "Rafael Montalvar", "Simon Haldane", "Tibor Kovarik", "Ulrik Sandmoen",
    ],
  ],
  [
    "Meadowlark",
    [
      "Viktor Blomgren", "William Hartnoll", "Yannick Perrodin", "Zoran Miladin",
      "Aidan Kilbride", "Benoit Charlemont", "Cristian Dragosan", "David Eskelund",
    ],
  ],
];

/** Everyone else rides in the peloton. */
const BREAKAWAY = [14, 3, 56, 75];
const CHASERS = [24, 35, 45, 62, 43, 28];
const DROPPED = [7, 22, 34, 51, 63];

export const RIDERS: Rider[] = TEAMS.flatMap(([team, names], teamIndex) =>
  names.map((name, index) => ({ bib: teamIndex * 10 + index + 1, name, team })),
);

/** From the first to the last. The gap changes evenly from the first to the last second. */
const GROUPS: { kind: GroupKind; riders: Rider[]; firstGap: number; lastGap: number }[] = [
  { kind: "breakaway", riders: findRiders(BREAKAWAY), firstGap: 0, lastGap: 0 },
  { kind: "chasers", riders: findRiders(CHASERS), firstGap: 125, lastGap: 35 },
  {
    kind: "peloton",
    riders: RIDERS.filter(({ bib }) => ![...BREAKAWAY, ...CHASERS, ...DROPPED].includes(bib)),
    firstGap: 310,
    lastGap: 80,
  },
  { kind: "dropped", riders: findRiders(DROPPED), firstGap: 560, lastGap: 610 },
];

const FIRST_KM = 112;
const AVERAGE_KMH = 44;
/** How much the speed goes up and down, and how long that takes. */
const CHANGE_KMH = 5;
const CHANGE_SECONDS = 900;

/** From the first moment of the stream until the breakaway finishes. */
const RACE_SECONDS = ((DISTANCE_KM - FIRST_KM) / AVERAGE_KMH) * 3600;

/** Where everyone is this many seconds after the page was opened. After the finish it repeats. */
export function groupsAt(seconds: number): Group[] {
  const now = (seconds * SPEED_UP) % RACE_SECONDS;

  return GROUPS.map(({ kind, riders, firstGap, lastGap }) => {
    const gapChange = (lastGap - firstGap) / RACE_SECONDS;
    const gap = firstGap + gapChange * now;
    return {
      kind,
      riders,
      kilometre: leaderKilometre(now - gap),
      gapSeconds: Math.round(gap),
      // Whoever closes the gap is faster than the leaders were at the same place.
      speedKmh: leaderSpeed(now - gap) * (1 - gapChange),
    };
  });
}

/** Where the first riders are at this second of the race. */
function leaderKilometre(second: number): number {
  const turn = (2 * Math.PI) / CHANGE_SECONDS;
  const even = FIRST_KM + (AVERAGE_KMH * second) / 3600;
  return Math.min(DISTANCE_KM, even + ((CHANGE_KMH / 3600) * (1 - Math.cos(turn * second))) / turn);
}

function leaderSpeed(second: number): number {
  return AVERAGE_KMH + CHANGE_KMH * Math.sin(((2 * Math.PI) / CHANGE_SECONDS) * second);
}

function findRiders(bibs: number[]): Rider[] {
  return RIDERS.filter(({ bib }) => bibs.includes(bib));
}
