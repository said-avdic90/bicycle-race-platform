import type { ReactNode } from "react";

import { Cyclist } from "./Cyclist";

const WIDTH = 640;
const HEIGHT = 360;

/** Units per second for what is as near as the riders. Everything behind them moves more slowly. */
const ROAD_SPEED = 260;
const WHEEL_RADIUS = 21;
const PEDAL_TURNS_PER_SECOND = 1.4;

/** The riders of the breakaway, from the last to the first. */
const RIDERS = [
  { jersey: "stroke-white", x: 66 },
  { jersey: "stroke-jersey-team", x: 188 },
  { jersey: "stroke-jersey-mountains", x: 312 },
  { jersey: "stroke-accent", x: 438 },
];

/** A drawing of the breakaway on a road by the sea, instead of the TV picture of a real race. */
export function RoadScene({ seconds }: { seconds: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      className="block size-full"
    >
      <path className="fill-picture-sky" d={`M0 0H${WIDTH}V${HEIGHT}H0Z`} />
      <circle cx={300} cy={58} r={24} className="fill-accent" />
      <Layer seconds={seconds} speed={4}>
        <path
          className="fill-white"
          d="M60 84a14 14 0 0 1 14-14 20 20 0 0 1 37-4 16 16 0 0 1 25 18zM356 58a11 11 0 0 1 11-11 16 16 0 0 1 30-3 13 13 0 0 1 20 14z"
        />
      </Layer>
      <path className="fill-picture-sea" d={`M0 150H${WIDTH}V${HEIGHT}H0Z`} />
      <Layer seconds={seconds} speed={10}>
        <path
          className="fill-picture-hills"
          d="M0 150C40 150 60 118 104 112C140 108 160 132 196 134C232 136 250 150 290 150ZM470 150C500 150 520 134 552 132C590 130 610 150 640 150Z"
        />
        <path className="fill-white" d="M392 164l12-28v28zM408 164v-20l9 20zM386 167h36l-6 7h-24z" />
      </Layer>
      <Layer seconds={seconds} speed={26}>
        <path
          className="fill-none stroke-white/70"
          strokeWidth={2}
          strokeLinecap="round"
          d="M30 172h34M150 184h52M268 170h26M344 190h60M470 176h40M560 188h44M90 200h40M250 204h30M520 206h36"
        />
      </Layer>
      <Layer seconds={seconds} speed={80}>
        <path
          className="fill-picture-coast"
          d="M0 262V226C30 214 60 214 92 224C120 208 150 210 176 226C220 220 250 226 280 234C330 216 372 214 410 228C450 220 480 206 520 218C560 212 600 216 640 226V262Z"
        />
        <path
          className="fill-picture-dark"
          d="M120 232c-9-22-7-52 0-70c7 18 9 48 0 70zM146 234c-7-18-5-40 0-54c6 14 7 36 0 54zM448 232c-9-22-7-56 0-74c7 18 9 52 0 74z"
        />
      </Layer>
      <path className="fill-picture-road" d={`M0 254H${WIDTH}V${HEIGHT}H0Z`} />
      <Layer seconds={seconds} speed={ROAD_SPEED * 0.8}>
        <path
          className="fill-none stroke-white"
          strokeWidth={5}
          d="M0 240H640M20 238V258M100 238V258M180 238V258M260 238V258M340 238V258M420 238V258M500 238V258M580 238V258"
        />
      </Layer>
      <Layer seconds={seconds} speed={ROAD_SPEED}>
        <path
          className="fill-none stroke-white/80"
          strokeWidth={4}
          d="M10 284H70M170 284H230M330 284H390M490 284H550"
        />
      </Layer>
      {RIDERS.map(({ jersey, x }, index) => (
        <Cyclist
          key={x}
          jersey={jersey}
          // Nobody keeps exactly the same distance.
          x={x + 7 * Math.sin(seconds * 0.7 + index * 2)}
          y={318 + 0.8 * Math.sin(seconds * 9 + index * 2)}
          wheelTurn={(seconds * ROAD_SPEED) / WHEEL_RADIUS}
          pedalTurn={seconds * PEDAL_TURNS_PER_SECOND * 2 * Math.PI + index * 1.7}
        />
      ))}
      <Layer seconds={seconds} speed={ROAD_SPEED * 1.5}>
        <path
          className="fill-picture-grass"
          d="M0 360V346C20 340 34 342 48 346C60 334 80 336 92 346C140 342 200 348 240 346C262 336 282 338 296 346C360 350 420 344 470 346C486 334 506 336 518 346C560 342 600 344 640 346V360Z"
        />
      </Layer>
    </svg>
  );
}

interface LayerProps {
  seconds: number;
  speed: number;
  /** As wide as the picture, with an end that fits its beginning. */
  children: ReactNode;
}

/** A part of the landscape that passes by without an end. */
function Layer({ seconds, speed, children }: LayerProps) {
  const shift = (seconds * speed) % WIDTH;

  return (
    <>
      <g transform={`translate(${(-shift).toFixed(2)} 0)`}>{children}</g>
      <g transform={`translate(${(WIDTH - shift).toFixed(2)} 0)`}>{children}</g>
    </>
  );
}
