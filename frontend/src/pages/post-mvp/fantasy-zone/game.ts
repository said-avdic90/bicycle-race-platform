import type { RiderType } from "../../../api/profiles";

export interface Rider {
  bib: number;
  name: string;
  team: string;
  type: RiderType;
  /** How many of all fans predict this rider, in percent. */
  pickedBy: number;
}

export interface Prediction {
  /** From the first to the last predicted place. */
  places: (Rider | null)[];
  /** The rider whose points count double. */
  doubleBib: number | null;
}

export const ROUND = {
  number: 6,
  count: 10,
  race: "Coast Classic",
  course: "Flat, 187.5 km",
};

export const POINTS = { exact: 10, oneOff: 6, inTopFive: 3 };
export const DOUBLE = 2;

export const RIDERS: Rider[] = [
  { bib: 11, name: "Callum Thorne", team: "Harbour Cycling", type: "sprinter", pickedBy: 64 },
  { bib: 68, name: "Ulrik Sandmoen", team: "Ironbridge", type: "sprinter", pickedBy: 52 },
  { bib: 4, name: "Tomas Varga", team: "Team Aurora", type: "sprinter", pickedBy: 47 },
  { bib: 13, name: "Bram Oosterling", team: "Harbour Cycling", type: "sprinter", pickedBy: 41 },
  { bib: 72, name: "William Hartnoll", team: "Meadowlark", type: "sprinter", pickedBy: 33 },
  { bib: 14, name: "Luca Montefalco", team: "Harbour Cycling", type: "all_rounder", pickedBy: 29 },
  { bib: 21, name: "Henrik Solvang", team: "Northwind", type: "all_rounder", pickedBy: 22 },
  { bib: 41, name: "Toby Ashgrove", team: "Red Kite Racing", type: "sprinter", pickedBy: 18 },
  { bib: 3, name: "Jonas Lindqvist", team: "Team Aurora", type: "all_rounder", pickedBy: 15 },
  { bib: 12, name: "Diego Salvatierra", team: "Harbour Cycling", type: "climber", pickedBy: 7 },
  { bib: 2, name: "Ruben Castellane", team: "Team Aurora", type: "climber", pickedBy: 4 },
];

/** The first five, the same as when the simulator of the app rides this race. */
export const RESULT = findRiders([68, 72, 11, 13, 41]);

/** Not finished yet, so that there is something left to choose. */
export const FIRST_PREDICTION: Prediction = {
  places: [...findRiders([11, 68, 4]), null, null],
  doubleBib: 11,
};

/** Into the chosen place, or else into the first empty one. */
export function addRider(prediction: Prediction, rider: Rider, chosen: number | null): Prediction {
  const target = chosen ?? prediction.places.indexOf(null);
  return {
    ...prediction,
    places: prediction.places.map((current, index) => (index === target ? rider : current)),
  };
}

export function removeRider(prediction: Prediction, bib: number): Prediction {
  return {
    ...prediction,
    places: prediction.places.map((rider) => (rider?.bib === bib ? null : rider)),
  };
}

export function swapPlaces(prediction: Prediction, first: number, second: number): Prediction {
  const { places } = prediction;
  return {
    ...prediction,
    places: places.map((rider, index) => {
      if (index === first) {
        return places[second] ?? null;
      }
      return index === second ? (places[first] ?? null) : rider;
    }),
  };
}

/** The place in which this rider finished, or nothing outside the top five. */
export function finishOf(rider: Rider): number | null {
  const index = RESULT.findIndex(({ bib }) => bib === rider.bib);
  return index === -1 ? null : index + 1;
}

export function pointsAt(prediction: Prediction, index: number): number {
  const rider = prediction.places[index];
  const finish = rider ? finishOf(rider) : null;
  if (!rider || finish === null) {
    return 0;
  }
  const factor = rider.bib === prediction.doubleBib ? DOUBLE : 1;
  return factor * pointsForDistance(Math.abs(finish - (index + 1)));
}

export function totalPoints(prediction: Prediction): number {
  return prediction.places.reduce((sum, _, index) => sum + pointsAt(prediction, index), 0);
}

function pointsForDistance(distance: number): number {
  if (distance === 0) {
    return POINTS.exact;
  }
  return distance === 1 ? POINTS.oneOff : POINTS.inTopFive;
}

function findRiders(bibs: number[]): Rider[] {
  return bibs.flatMap((bib) => RIDERS.filter((rider) => rider.bib === bib));
}
