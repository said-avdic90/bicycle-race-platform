import { expect, it } from "vitest";

import {
  addRider,
  FIRST_PREDICTION,
  finishOf,
  pointsAt,
  type Prediction,
  removeRider,
  RESULT,
  RIDERS,
  swapPlaces,
  totalPoints,
} from "./game";

/** The race ends with 68, 72, 11, 13 and 41. */
function predict(bibs: number[], doubleBib: number | null = null): Prediction {
  return {
    places: bibs.map((bib) => RIDERS.find((rider) => rider.bib === bib) ?? null),
    doubleBib,
  };
}

function bibsOf(prediction: Prediction): (number | undefined)[] {
  return prediction.places.map((rider) => rider?.bib);
}

it("gives 10 points for the exact place, 6 for one off, 3 in the top five and 0 outside", () => {
  const prediction = predict([68, 11, 13, 14, 72]);

  expect(prediction.places.map((_, index) => pointsAt(prediction, index))).toEqual([
    10, 6, 6, 0, 3,
  ]);
  expect(totalPoints(prediction)).toBe(25);
});

it("counts one rider double", () => {
  expect(totalPoints(predict([68, 11, 13, 14, 72], 68))).toBe(35);
  expect(totalPoints(predict([68, 11, 13, 14, 72], 14))).toBe(25);
});

it("gives 60 points for a perfect prediction", () => {
  expect(totalPoints(predict([68, 72, 11, 13, 41], 41))).toBe(60);
});

it("adds a rider to the first empty place, or to the chosen one", () => {
  const [rider] = RESULT.slice(1);
  if (!rider) {
    throw new Error("The result has fewer than two riders.");
  }

  expect(bibsOf(addRider(FIRST_PREDICTION, rider, null))).toEqual([11, 68, 4, 72, undefined]);
  expect(bibsOf(addRider(FIRST_PREDICTION, rider, 4))).toEqual([11, 68, 4, undefined, 72]);
  expect(bibsOf(addRider(FIRST_PREDICTION, rider, 0))).toEqual([72, 68, 4, undefined, undefined]);
});

it("moves and removes riders", () => {
  expect(bibsOf(swapPlaces(FIRST_PREDICTION, 0, 2))).toEqual([4, 68, 11, undefined, undefined]);
  expect(bibsOf(swapPlaces(FIRST_PREDICTION, 0, 3))).toEqual([undefined, 68, 4, 11, undefined]);
  expect(bibsOf(removeRider(FIRST_PREDICTION, 68))).toEqual([11, undefined, 4, undefined, undefined]);
});

it("knows where a rider finished", () => {
  expect(RESULT.map(finishOf)).toEqual([1, 2, 3, 4, 5]);
  expect(predict([14]).places.map((rider) => rider && finishOf(rider))).toEqual([null]);
});
