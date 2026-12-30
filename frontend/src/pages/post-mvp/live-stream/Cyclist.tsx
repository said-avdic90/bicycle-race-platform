interface Point {
  x: number;
  y: number;
}

/** All sizes are for a bicycle on the ground at y = 0 that rides to the right. */
const WHEEL_RADIUS = 21;
const REAR_WHEEL = { x: 0, y: -WHEEL_RADIUS };
const FRONT_WHEEL = { x: 62, y: -WHEEL_RADIUS };
const PEDALS = { x: 25, y: -20 };
const SADDLE = { x: 15, y: -60 };
const HANDLEBAR = { x: 55, y: -57 };

const HIP = { x: 17, y: -65 };
const SHOULDER = { x: 46, y: -87 };
const HAND = { x: 61, y: -60 };
const ELBOW = { x: 50, y: -69 };
const CRANK = 10;
const THIGH = 29;
const SHIN = 30;

const FRAME = [
  line(REAR_WHEEL, PEDALS, SADDLE, REAR_WHEEL),
  line(SADDLE, { x: 53, y: -52 }, PEDALS),
  line(HANDLEBAR, FRONT_WHEEL),
].join("");

interface CyclistProps {
  /** A class for the color of the jersey. */
  jersey: string;
  x: number;
  y: number;
  /** How far the wheels and the pedals have turned, in radians. */
  wheelTurn: number;
  pedalTurn: number;
}

/** A rider seen from the side, as on a motorbike next to them. */
export function Cyclist({ jersey, x, y, wheelTurn, pedalTurn }: CyclistProps) {
  return (
    <g
      transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx={31} cy={1} rx={56} ry={4} className="fill-picture-dark/30" />
      <Leg turn={pedalTurn + Math.PI} isFar />
      <Wheel center={REAR_WHEEL} turn={wheelTurn} />
      <Wheel center={FRONT_WHEEL} turn={wheelTurn} />
      <path
        className="fill-none stroke-white"
        strokeWidth={3}
        d={FRAME}
      />
      <path
        className="fill-none stroke-picture-dark"
        strokeWidth={3.5}
        d="M9 -61H21M52 -58H61a5 5 0 0 1 0 10H58"
      />
      <Leg turn={pedalTurn} />
      <path className={`fill-none ${jersey}`} strokeWidth={15} d="M21 -69L42 -84" />
      <path
        className="fill-none stroke-picture-skin"
        strokeWidth={5}
        d={line(SHOULDER, ELBOW, HAND)}
      />
      <path className={`fill-none ${jersey}`} strokeWidth={7} d="M46 -87L48.5 -77" />
      <circle cx={57} cy={-97} r={7} className="fill-picture-skin" />
      <path className="fill-picture-dark" d="M47 -97c-1 -9 5 -13 11 -12c6 1 9 5 9 9c-6 -1 -14 0 -20 3z" />
      <path className="stroke-accent" strokeWidth={2.5} d="M60.5 -98H64.5" />
    </g>
  );
}

function Wheel({ center, turn }: { center: Point; turn: number }) {
  const degrees = (turn * 180) / Math.PI;

  return (
    <g transform={`translate(${center.x} ${center.y}) rotate(${degrees.toFixed(1)})`}>
      <circle r={WHEEL_RADIUS - 1.5} className="fill-none stroke-picture-dark" strokeWidth={3} />
      <path
        className="stroke-picture-dark/50"
        strokeWidth={1}
        d="M-19 0H19M0 -19V19M-13.4 -13.4L13.4 13.4M-13.4 13.4L13.4 -13.4"
      />
    </g>
  );
}

function Leg({ turn, isFar = false }: { turn: number; isFar?: boolean }) {
  const foot = {
    x: PEDALS.x + CRANK * Math.cos(turn),
    y: PEDALS.y + CRANK * Math.sin(turn),
  };
  const knee = findKnee(foot);

  return (
    <g className={`fill-none ${isFar ? "opacity-60" : ""}`}>
      <path className="stroke-picture-dark" strokeWidth={2.5} d={line(PEDALS, foot)} />
      <path className="stroke-picture-skin" strokeWidth={6} d={line(knee, foot)} />
      <path className="stroke-picture-dark" strokeWidth={10} d={line(HIP, knee)} />
      <path
        className="stroke-white"
        strokeWidth={5}
        d={line(foot, { x: foot.x + 7, y: foot.y + 1 })}
      />
    </g>
  );
}

/** The thigh and the shin keep their length, so there is one place for the knee in front. */
function findKnee(foot: Point): Point {
  const across = { x: foot.x - HIP.x, y: foot.y - HIP.y };
  const distance = Math.hypot(across.x, across.y);
  const along = (THIGH ** 2 - SHIN ** 2 + distance ** 2) / (2 * distance);
  const forward = Math.sqrt(Math.max(0, THIGH ** 2 - along ** 2));
  return {
    x: HIP.x + (across.x * along + across.y * forward) / distance,
    y: HIP.y + (across.y * along - across.x * forward) / distance,
  };
}

function line(...points: Point[]): string {
  return `M${points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
}
