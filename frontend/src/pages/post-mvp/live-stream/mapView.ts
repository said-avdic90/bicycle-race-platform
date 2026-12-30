import type { GroupKind } from "../../../api/races";
import { MAP_HEIGHT, MAP_WIDTH, type MapPoint, pointAt, rightAt, UNITS_PER_KM } from "./course";
import type { Group, Rider } from "./race";

/** What part of the map is visible: its middle and how much larger it is. */
export interface View extends MapPoint {
  scale: number;
}

export interface Dot extends MapPoint {
  rider: Rider;
  kind: GroupKind;
}

const CLOSE_UP_SCALE = 9;

/** How many ride next to each other. */
const LANES: Record<GroupKind, number> = { breakaway: 1, chasers: 2, peloton: 5, dropped: 1 };

/** Between two dots. True distances would put a whole group into one dot. */
const DOT_SPACE = { wholeMap: 4.5, closeUp: 13 };

/** The view between the whole map (zoom 0) and the close-up of one place (zoom 1). */
export function viewAt(zoom: number, place: MapPoint): View {
  const scale = CLOSE_UP_SCALE ** zoom;
  // This way the place moves evenly to the middle.
  const share = (1 - 1 / scale) / (1 - 1 / CLOSE_UP_SCALE);
  return {
    x: keepInside(MAP_WIDTH, MAP_WIDTH / 2 + (place.x - MAP_WIDTH / 2) * share, scale),
    y: keepInside(MAP_HEIGHT, MAP_HEIGHT / 2 + (place.y - MAP_HEIGHT / 2) * share, scale),
    scale,
  };
}

/** Where a point of the map is in this view. */
export function project(view: View, point: MapPoint): MapPoint {
  return {
    x: (point.x - view.x) * view.scale + MAP_WIDTH / 2,
    y: (point.y - view.y) * view.scale + MAP_HEIGHT / 2,
  };
}

/** A dot for every rider of a group. The first one is where the group is, the others behind it. */
export function placeRiders(group: Group, zoom: number, view: View): Dot[] {
  const lanes = LANES[group.kind];
  const space = DOT_SPACE.wholeMap + (DOT_SPACE.closeUp - DOT_SPACE.wholeMap) * zoom;

  return group.riders.map((rider, index) => {
    const row = Math.floor(index / lanes);
    // Nobody rides exactly in a row. The sine is only a simple way to be different for every bib.
    const toTheSide = index === 0 ? 0 : 0.35 * Math.sin(rider.bib * 7);
    const behind = index === 0 ? 0 : 0.35 * (1 + Math.sin(rider.bib * 3));
    const lane = (index % lanes) - (lanes - 1) / 2 + toTheSide;
    const kilometre = group.kilometre - ((row + behind) * space) / view.scale / UNITS_PER_KM;
    const middle = project(view, pointAt(kilometre));
    const right = rightAt(kilometre);
    return {
      rider,
      kind: group.kind,
      x: middle.x + right.x * lane * space,
      y: middle.y + right.y * lane * space,
    };
  });
}

export type Side = "above" | "below" | "left" | "right";

/** Where on the screen this side of a rider is, so that a label does not cover the course. */
export function sideOf(kilometre: number, side: "leftHand" | "rightHand" | "ahead"): Side {
  const right = rightAt(kilometre);
  const { x, y } = {
    rightHand: right,
    leftHand: { x: -right.x, y: -right.y },
    ahead: { x: right.y, y: -right.x },
  }[side];
  if (Math.abs(x) > Math.abs(y)) {
    return x > 0 ? "right" : "left";
  }
  return y > 0 ? "below" : "above";
}

function keepInside(size: number, middle: number, scale: number): number {
  const half = size / 2 / scale;
  return Math.min(Math.max(middle, half), size - half);
}
