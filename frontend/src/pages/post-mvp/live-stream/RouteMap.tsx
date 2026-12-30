import type { ReactNode } from "react";

import type { GroupKind } from "../../../api/races";
import { formatShortWaypoint, GROUP_NAMES } from "../../../format";
import { MAP_HEIGHT, MAP_WIDTH, type MapPoint, pathUntil, pointAt } from "./course";
import { Landscape, VILLAGES } from "./Landscape";
import { type Dot, placeRiders, project, type Side, sideOf, viewAt } from "./mapView";
import { type Group, WAYPOINTS } from "./race";

const DOT_COLORS: Record<GroupKind, string> = {
  breakaway: "fill-accent stroke-on-accent",
  chasers: "fill-primary-line stroke-ink",
  peloton: "fill-primary stroke-surface",
  dropped: "fill-surface stroke-ink",
};

interface RouteMapProps {
  groups: Group[];
  chosenBib: number;
  onChoose: (bib: number) => void;
  /** From the whole map (0) to the close-up of the chosen rider (1). */
  zoom: number;
}

/** The course, and a dot for every rider where the GPS tag on the bike says they are. */
export function RouteMap({ groups, chosenBib, onChoose, zoom }: RouteMapProps) {
  const leaders = groups[0];
  const chosenGroup = groups.find(({ riders }) => riders.some(({ bib }) => bib === chosenBib));
  const chosenKilometre = chosenGroup?.kilometre ?? 0;
  const view = viewAt(zoom, pointAt(chosenKilometre));
  // The first riders are drawn last, so that nobody covers them.
  const dots = groups.toReversed().flatMap((group) => placeRiders(group, zoom, view));
  const chosenDot = dots.find(({ rider }) => rider.bib === chosenBib);
  // The name of the chosen rider marks their group. The whole course has no room for all others.
  const namedGroups = groups
    .filter((group) => group !== chosenGroup)
    .filter(({ kind }) => zoom === 1 || kind === "breakaway" || kind === "peloton");

  return (
    <div className="relative overflow-hidden rounded-xl border border-line">
      <svg
        role="img"
        aria-label="Map of the course with every rider on it"
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        className="block w-full"
      >
        <Landscape view={view} ridden={pathUntil(leaders?.kilometre ?? 0)} />
        {WAYPOINTS.map(({ id, kilometre }) => {
          const { x, y } = project(view, pointAt(kilometre));
          return (
            <circle key={id} cx={x} cy={y} r={5} className="fill-surface stroke-ink" strokeWidth={2} />
          );
        })}
        {dots.map((dot) => (
          <RiderDot
            key={dot.rider.bib}
            dot={dot}
            radius={4.5 + 2 * zoom}
            onChoose={() => onChoose(dot.rider.bib)}
          />
        ))}
        {chosenDot && (
          <circle
            cx={chosenDot.x}
            cy={chosenDot.y}
            r={11 + 2 * zoom}
            className="pointer-events-none fill-none stroke-danger"
            strokeWidth={3}
          />
        )}
      </svg>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 text-xs font-medium">
        {VILLAGES.map(({ name, x, y }) => (
          <Label key={name} at={project(view, { x, y })} position="under" isOnlyForLargeScreens isQuiet>
            {name}
          </Label>
        ))}
        <Label at={project(view, { x: 196, y: 456 })} position="under">
          Start and finish
        </Label>
        {WAYPOINTS.map((waypoint) => (
          <Label key={waypoint.id} at={project(view, pointAt(waypoint.kilometre))} position="above">
            {formatShortWaypoint(waypoint)}
          </Label>
        ))}
        {namedGroups.map(({ kind, kilometre }, index) => (
          <Label
            key={kind}
            at={project(view, pointAt(kilometre))}
            // By turns, because the groups can be close to each other.
            position={sideOf(kilometre, index % 2 === 0 ? "rightHand" : "leftHand")}
            isOnlyForLargeScreens={zoom < 1}
          >
            {GROUP_NAMES[kind]}
          </Label>
        ))}
        {chosenDot && (
          <Label
            at={chosenDot}
            // Ahead of the others there are more riders.
            position={sideOf(chosenKilometre, chosenGroup === leaders ? "ahead" : "leftHand")}
            isOnlyForLargeScreens={zoom < 1}
          >
            {chosenDot.rider.bib} · {chosenDot.rider.name}
          </Label>
        )}
      </div>
    </div>
  );
}

interface RiderDotProps {
  dot: Dot;
  radius: number;
  onChoose: () => void;
}

/** The list next to the map does the same for the keyboard. */
function RiderDot({ dot, radius, onChoose }: RiderDotProps) {
  const { rider, kind, x, y } = dot;

  return (
    <circle
      cx={x}
      cy={y}
      r={radius}
      className={`cursor-pointer ${DOT_COLORS[kind]}`}
      strokeWidth={1.5}
      onClick={onChoose}
    >
      <title>{`${rider.bib} ${rider.name}`}</title>
    </circle>
  );
}

const LABEL_POSITIONS: Record<Side | "under", string> = {
  above: "-translate-x-1/2 -translate-y-[calc(100%+1rem)]",
  below: "-translate-x-1/2 translate-y-4",
  left: "-translate-x-[calc(100%+1rem)] -translate-y-1/2",
  right: "translate-x-4 -translate-y-1/2",
  // Without a space, for what is a part of the map.
  under: "-translate-x-1/2",
};

interface LabelProps {
  at: MapPoint;
  position: keyof typeof LABEL_POSITIONS;
  /** For what only helps to find the way. */
  isQuiet?: boolean;
  /** Where a phone has no room for it. */
  isOnlyForLargeScreens?: boolean;
  children: ReactNode;
}

/** Not a part of the drawing, so that it can be read on a phone too. */
function Label(props: LabelProps) {
  const { at, position, isQuiet = false, isOnlyForLargeScreens = false, children } = props;

  return (
    <span
      className={`absolute rounded px-1.5 py-0.5 whitespace-nowrap ${
        isQuiet ? "text-muted" : "bg-surface text-ink"
      } ${isOnlyForLargeScreens ? "max-sm:hidden" : ""} ${LABEL_POSITIONS[position]}`}
      style={{ left: `${(at.x / MAP_WIDTH) * 100}%`, top: `${(at.y / MAP_HEIGHT) * 100}%` }}
    >
      {children}
    </span>
  );
}
