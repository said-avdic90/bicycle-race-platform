/** The size of the map. All points on it are in these units. */
export const MAP_WIDTH = 840;
export const MAP_HEIGHT = 540;

export const DISTANCE_KM = 187.5;

export interface MapPoint {
  x: number;
  y: number;
}

/** Where the course turns, from the start to the finish. */
const CORNERS: [x: number, y: number][] = [
  [178, 446],
  [120, 398],
  [82, 322],
  [118, 246],
  [94, 160],
  [168, 92],
  [262, 118],
  [330, 66],
  [420, 104],
  [492, 58],
  [596, 72],
  [668, 128],
  [648, 206],
  [716, 268],
  [676, 336],
  [596, 366],
  [566, 436],
  [492, 470],
  [424, 446],
  [368, 392],
  [296, 372],
  [250, 410],
  [214, 440],
];

/** Between two corners. More would not be visible. */
const STEPS = 24;

interface MeasuredPoint extends MapPoint {
  /** From the start, in the units of the map. */
  length: number;
}

const POINTS = measure(smooth(CORNERS));
const LENGTH = POINTS.at(-1)?.length ?? 0;

/** How long a kilometre is on the map. */
export const UNITS_PER_KM = LENGTH / DISTANCE_KM;

export const COURSE_PATH = toPath(POINTS);

/** A line on the map that bends at every corner, for example a coast. */
export function curveThrough(corners: [x: number, y: number][]): string {
  return toPath(smooth(corners));
}

/** The part of the course that is already ridden. */
export function pathUntil(kilometre: number): string {
  const length = kilometre * UNITS_PER_KM;
  return toPath([...POINTS.filter((point) => point.length < length), pointAt(kilometre)]);
}

export function pointAt(kilometre: number): MapPoint {
  const length = Math.min(Math.max(kilometre * UNITS_PER_KM, 0), LENGTH);
  const [from, to] = findPiece(length);
  const share = (length - from.length) / (to.length - from.length);
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
}

/** Which way is to the right of a rider at this kilometre. Its length is 1. */
export function rightAt(kilometre: number): MapPoint {
  const [from, to] = findPiece(Math.min(Math.max(kilometre * UNITS_PER_KM, 0), LENGTH));
  const length = to.length - from.length;
  return { x: (from.y - to.y) / length, y: (to.x - from.x) / length };
}

function findPiece(length: number): [from: MeasuredPoint, to: MeasuredPoint] {
  const next = Math.max(
    1,
    POINTS.findIndex((point) => point.length >= length),
  );
  const [from, to] = POINTS.slice(next - 1, next + 1);
  if (!from || !to) {
    throw new Error("The course has too few points.");
  }
  return [from, to];
}

/** A curve through all corners (Catmull-Rom). */
function smooth(corners: [number, number][]): MapPoint[] {
  const curve: MapPoint[] = [];
  corners.slice(0, -1).forEach((from, index) => {
    const to = corners[index + 1] ?? from;
    const before = corners[index - 1] ?? from;
    const after = corners[index + 2] ?? to;
    for (let step = 0; step < STEPS; step++) {
      const [x, y] = [0, 1].map((axis) =>
        bend(before[axis] ?? 0, from[axis] ?? 0, to[axis] ?? 0, after[axis] ?? 0, step / STEPS),
      );
      curve.push({ x: x ?? 0, y: y ?? 0 });
    }
  });
  const [x, y] = corners.at(-1) ?? [0, 0];
  return [...curve, { x, y }];
}

function bend(before: number, from: number, to: number, after: number, share: number): number {
  return (
    from +
    0.5 *
      share *
      (to -
        before +
        share *
          (2 * before - 5 * from + 4 * to - after + share * (3 * (from - to) + after - before)))
  );
}

function measure(points: MapPoint[]): MeasuredPoint[] {
  let length = 0;
  return points.map((point, index) => {
    const last = points[index - 1] ?? point;
    length += Math.hypot(point.x - last.x, point.y - last.y);
    return { ...point, length };
  });
}

function toPath(points: MapPoint[]): string {
  return `M${points.map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`).join("L")}`;
}
