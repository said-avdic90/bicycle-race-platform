import { COURSE_PATH, curveThrough, MAP_HEIGHT, MAP_WIDTH, type MapPoint } from "./course";
import type { View } from "./mapView";

const SEA = `${curveThrough([
  [0, 432],
  [58, 440],
  [112, 446],
  [150, 482],
  [202, 480],
  [244, 460],
  [274, 432],
  [302, 408],
  [350, 426],
  [404, 480],
  [484, 508],
  [560, 494],
  [610, 438],
  [644, 400],
  [704, 374],
  [764, 298],
  [840, 280],
])}V${MAP_HEIGHT}H0Z`;

const RIVER = curveThrough([
  [372, 0],
  [388, 70],
  [356, 160],
  [398, 240],
  [372, 320],
  [398, 400],
  [410, 490],
]);

const ROADS = [
  curveThrough([
    [0, 250],
    [118, 246],
    [250, 290],
    [388, 270],
    [530, 230],
    [648, 206],
    [840, 174],
  ]),
  curveThrough([
    [262, 118],
    [230, 210],
    [250, 290],
    [296, 372],
  ]),
  curveThrough([
    [596, 72],
    [560, 150],
    [530, 230],
    [596, 366],
  ]),
].join("");

const PATHS = [
  "M94 160L0 130M168 92L150 0M250 290L190 350L120 398M388 270L420 190L420 104M530 230L470 330L492 470",
  "M668 128L840 40M716 268L840 242M676 336L600 290L530 230M230 210L320 200L356 160M596 72L620 0",
  "M640 180L700 180L740 220M660 100L640 40M700 300L650 290L620 330M560 400L520 380L470 330",
].join("");

/** The middle and the size of every forest. */
const FORESTS: [x: number, y: number, size: number][] = [
  [470, 180, 34],
  [505, 165, 26],
  [440, 205, 22],
  [180, 300, 30],
  [208, 320, 22],
  [200, 160, 24],
  [222, 146, 18],
  [320, 330, 20],
  [600, 170, 20],
  [616, 186, 14],
  [735, 200, 24],
  [752, 216, 18],
  [660, 250, 13],
  [672, 262, 9],
  [560, 320, 18],
  [40, 200, 26],
  [30, 340, 24],
  [52, 356, 16],
  [300, 30, 22],
  [720, 30, 26],
  [450, 390, 18],
  [700, 160, 10],
];

/** Around the only climb of the race. */
const HILL = { x: 700, y: 226, sizes: [46, 32, 18] };

interface Village extends MapPoint {
  name: string;
}

export const VILLAGES: Village[] = [
  { name: "Port Alder", x: 196, y: 392 },
  { name: "Fernhill", x: 168, y: 236 },
  { name: "Oakridge", x: 500, y: 82 },
  { name: "Highmoor", x: 610, y: 228 },
  { name: "Kestrel Bay", x: 632, y: 308 },
  { name: "Saltmere", x: 530, y: 416 },
  { name: "Millbrook", x: 272, y: 270 },
];

/** The same few houses for every village. Its name stands below them. */
const HOUSES = "M-14 -13h6v5h-6zM-5 -17h5v7h-5zM3 -14h7v5h-7zM-9 -5h7v5h-7zM1 -6h5v6h-5zM9 -6h5v4h-5z";

/** Land, sea and roads, all made up. The lines keep their width when the map gets larger. */
export function Landscape({ view, ridden }: { view: View; ridden: string }) {
  const { x, y, scale } = view;
  // In the close-up the course is a road under the riders.
  const courseWidth = (5 + 3 * Math.log(scale)) / scale;

  return (
    <>
      <path className="fill-quiet" d={`M0 0H${MAP_WIDTH}V${MAP_HEIGHT}H0Z`} />
      <g
        transform={`translate(${MAP_WIDTH / 2} ${MAP_HEIGHT / 2}) scale(${scale}) translate(${-x} ${-y})`}
        className="fill-none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {FORESTS.map(([middleX, middleY, size]) => (
          <ellipse
            key={`${middleX}-${middleY}`}
            cx={middleX}
            cy={middleY}
            rx={size}
            ry={size * 0.7}
            className="fill-success-soft"
          />
        ))}
        {HILL.sizes.map((size) => (
          <ellipse
            key={size}
            cx={HILL.x}
            cy={HILL.y}
            rx={size}
            ry={size * 0.7}
            className="stroke-control/50"
            strokeWidth={1 / scale}
          />
        ))}
        <path className="fill-primary-line" d={SEA} />
        <path className="stroke-primary-line" strokeWidth={5} d={RIVER} />
        <path className="stroke-surface" strokeWidth={2 / scale} d={PATHS} />
        <path className="stroke-surface" strokeWidth={4 / scale} d={ROADS} />
        {VILLAGES.map((village) => (
          <path
            key={village.name}
            transform={`translate(${village.x} ${village.y}) scale(0.7)`}
            className="fill-control/60"
            d={HOUSES}
          />
        ))}
        <path className="stroke-surface" strokeWidth={courseWidth * 2} d={COURSE_PATH} />
        <path className="stroke-control" strokeWidth={courseWidth} d={COURSE_PATH} />
        <path className="stroke-primary" strokeWidth={courseWidth} d={ridden} />
      </g>
    </>
  );
}
