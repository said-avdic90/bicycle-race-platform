export interface Member {
  name: string;
  /** Before this round. */
  points: number;
  roundPoints: number;
}

export interface League {
  id: string;
  name: string;
  isGlobal: boolean;
  memberCount: number;
  /** Everyone but you. Of a global league only the first three. */
  members: Member[];
  /** Only a league of your own has one. */
  inviteCode?: string;
}

export interface Row {
  place: number;
  name: string;
  isYou: boolean;
  points: number;
  /** Empty until the race is over. */
  roundPoints: number | null;
  /** How many places better than before the round. Below zero if worse. */
  change: number;
}

export const YOUR_POINTS = 187;

export const ALL_FANS: League = {
  id: "all-fans",
  name: "All fans",
  isGlobal: true,
  memberCount: 48_310,
  members: [
    { name: "Freya Lindholm", points: 268, roundPoints: 26 },
    { name: "Oliver Tanaka", points: 265, roundPoints: 19 },
    { name: "Ines Carvalho", points: 261, roundPoints: 31 },
  ],
};

export const YOUR_LEAGUES: League[] = [
  {
    id: "sunday-riders",
    name: "Sunday Riders",
    isGlobal: false,
    memberCount: 8,
    inviteCode: "RIDE-4821",
    members: [
      { name: "Maja Dahl", points: 203, roundPoints: 6 },
      { name: "Peter Novak", points: 196, roundPoints: 22 },
      { name: "Elena Rossi", points: 191, roundPoints: 12 },
      { name: "Tom Becker", points: 184, roundPoints: 27 },
      { name: "Sofia Marin", points: 179, roundPoints: 15 },
      { name: "Hugo Lang", points: 168, roundPoints: 32 },
      { name: "Anna Kowalska", points: 155, roundPoints: 18 },
    ],
  },
  ALL_FANS,
];

export const OTHER_GLOBAL_LEAGUES: League[] = [
  {
    id: "sprint-club",
    name: "Sprint Club",
    isGlobal: true,
    memberCount: 6_214,
    members: [
      { name: "Marcus Webb", points: 254, roundPoints: 34 },
      { name: "Yuki Sorensen", points: 249, roundPoints: 28 },
      { name: "Clara Petit", points: 243, roundPoints: 21 },
    ],
  },
  {
    id: "climbers-corner",
    name: "Climbers' Corner",
    isGlobal: true,
    memberCount: 9_870,
    members: [
      { name: "Ines Carvalho", points: 261, roundPoints: 31 },
      { name: "Jan Vermeer", points: 252, roundPoints: 6 },
      { name: "Lucia Ferrer", points: 247, roundPoints: 13 },
    ],
  },
];

export function createLeague(name: string, number: number): League {
  return {
    id: `own-${number}`,
    name,
    isGlobal: false,
    memberCount: 1,
    inviteCode: `RIDE-${5300 + number}`,
    members: [],
  };
}

/** The table of a league, before the round or after it. */
export function standingsOf(league: League, yourRoundPoints: number | null): Row[] {
  const before = placesIn(league, 0, false);
  const after = placesIn(league, yourRoundPoints ?? 0, yourRoundPoints !== null);

  return after.map((row, index) => ({
    ...row,
    roundPoints: yourRoundPoints === null ? null : row.roundPoints,
    change: (before.find(({ name }) => name === row.name)?.place ?? index + 1) - row.place,
  }));
}

export function yourRow(league: League, yourRoundPoints: number | null): Row | undefined {
  return standingsOf(league, yourRoundPoints).find(({ isYou }) => isYou);
}

function placesIn(league: League, yourRoundPoints: number, isOver: boolean) {
  const others = league.members.map(({ name, points, roundPoints }) => ({
    name,
    isYou: false,
    points: points + (isOver ? roundPoints : 0),
    roundPoints,
  }));
  const you = {
    name: "You",
    isYou: true,
    points: YOUR_POINTS + yourRoundPoints,
    roundPoints: yourRoundPoints,
  };
  const rows = [...others, you].sort((first, second) => second.points - first.points);

  return rows.map((row, index) => ({
    ...row,
    place: row.isYou && league.isGlobal ? globalPlace(league, row.points, rows) : index + 1,
  }));
}

/** Made up: only the first three are known, but more points must always give a better place. */
function globalPlace(league: League, yourPoints: number, rows: { points: number }[]): number {
  const best = Math.max(...rows.map(({ points }) => points));
  const place = Math.round(league.memberCount * (1 - yourPoints / best) ** 2);
  return Math.max(place, rows.length);
}
