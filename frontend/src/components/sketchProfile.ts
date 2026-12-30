import type { StageSummary, WaypointSummary } from "../api/races";

type StageType = StageSummary["type"];

/** Everything is in percent of the drawing: from the left, and from the bottom. */
interface Label {
  waypoint: WaypointSummary;
  left: number;
  height: number;
}

export interface ProfileSketch {
  path: string;
  labels: Label[];
  heightAt: (left: number) => number;
}

const GROUND: Record<StageType, { height: number; waves: number }> = {
  flat: { height: 14, waves: 2 },
  hilly: { height: 18, waves: 5 },
  mountain: { height: 20, waves: 4 },
};
const CLIMB_HEIGHTS: Record<number, number> = { 1: 74, 2: 52, 3: 36 };
// A higher climb is also longer, and the way down is steeper than the way up.
const ASCENT_PER_HEIGHT = 0.2;
const DESCENT_PER_HEIGHT = 0.13;

const LABEL_WIDTH = 12;
const LABEL_HEIGHT = 14;

/**
 * The race has no data about real heights. The profile is a sketch, made only of the type of the
 * stage and of the place and category of every climb (RACE-11).
 */
export function sketchProfile(
  type: StageType,
  distanceKm: number,
  waypoints: WaypointSummary[],
): ProfileSketch {
  const leftOf = (waypoint: WaypointSummary) => (waypoint.kilometre / distanceKm) * 100;
  const climbs = waypoints.map((waypoint) => ({
    top: leftOf(waypoint),
    height: CLIMB_HEIGHTS[waypoint.category ?? 0] ?? 0,
  }));

  function heightAt(left: number): number {
    const { height, waves } = GROUND[type];
    const ground = height + waves * (Math.sin(left / 5) + Math.sin(left / 2.3) / 2);
    return Math.max(ground, ...climbs.map((climb) => heightOnClimb(climb, left, ground)));
  }

  return {
    path: drawPath(heightAt, climbs.map((climb) => climb.top)),
    labels: placeLabels(
      waypoints.map((waypoint) => {
        const left = leftOf(waypoint);
        return { waypoint, left, height: heightAt(left) };
      }),
    ),
    heightAt,
  };
}

function heightOnClimb(climb: { top: number; height: number }, left: number, ground: number) {
  const isGoingUp = left <= climb.top;
  const length = climb.height * (isGoingUp ? ASCENT_PER_HEIGHT : DESCENT_PER_HEIGHT);
  const fromTop = Math.abs(climb.top - left) / length;
  return fromTop < 1 ? ground + (climb.height - ground) * (1 - fromTop) ** 1.3 : 0;
}

function drawPath(heightAt: (left: number) => number, tops: number[]): string {
  const steps = Array.from({ length: 201 }, (_, index) => index / 2);
  // With the tops themselves, so that no climb loses its highest point.
  const points = [...steps, ...tops].sort((a, b) => a - b);
  const line = points.map((left) => `L${left.toFixed(2)} ${(100 - heightAt(left)).toFixed(2)}`);
  return `M0 100${line.join("")}L100 100Z`;
}

/** A label stands on the profile, or above another label that is in its way. */
function placeLabels(labels: Label[]): Label[] {
  const placed: Label[] = [];
  for (const label of labels) {
    const close = placed.filter((other) => Math.abs(other.left - label.left) < LABEL_WIDTH);
    // From the lowest one, so that the label can only move up and past each of them once.
    const height = close
      .sort((a, b) => a.height - b.height)
      .reduce(
        (current, other) =>
          Math.abs(other.height - current) < LABEL_HEIGHT ? other.height + LABEL_HEIGHT : current,
        label.height,
      );
    placed.push({ ...label, height });
  }
  return placed;
}
