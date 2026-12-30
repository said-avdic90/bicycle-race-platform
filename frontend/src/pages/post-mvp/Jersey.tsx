/** The body and the sleeves, so that every team looks different. */
const TEAM_COLORS: Record<string, [body: string, sleeves: string]> = {
  "Team Aurora": ["fill-jersey-team", "fill-white"],
  "Harbour Cycling": ["fill-picture-coast", "fill-accent"],
  Northwind: ["fill-picture-sea", "fill-picture-dark"],
  "Granite Peak": ["fill-picture-road", "fill-picture-dark"],
  "Red Kite Racing": ["fill-jersey-mountains", "fill-white"],
  Silverline: ["fill-white", "fill-picture-hills"],
  Ironbridge: ["fill-picture-dark", "fill-jersey-mountains"],
  Meadowlark: ["fill-jersey-points", "fill-accent"],
};

const BODY = "M22 8C25 15 39 15 42 8L49 12V57H15V12Z";
const SLEEVES = "M15 12L9 16L3 31L13 35L15 31ZM49 12L55 16L61 31L51 35L49 31Z";

interface JerseyProps {
  team: string;
  bib: number;
  size: string;
}

/** The jersey of a team with the bib number of a rider, always next to the name. */
export function Jersey({ team, bib, size }: JerseyProps) {
  const [body, sleeves] = TEAM_COLORS[team] ?? ["fill-white", "fill-white"];

  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={`shrink-0 ${size}`}>
      <g className="stroke-control" strokeWidth={1.5} strokeLinejoin="round">
        <path className={sleeves} d={SLEEVES} />
        <path className={body} d={BODY} />
      </g>
      <rect x={20} y={27} width={24} height={19} rx={2.5} className="fill-white" />
      <text
        x={32}
        y={41.5}
        textAnchor="middle"
        className="fill-picture-dark text-[15px] font-semibold"
      >
        {bib}
      </text>
    </svg>
  );
}

/** Where a rider is still missing. */
export function EmptyJersey({ size }: { size: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={`shrink-0 ${size}`}>
      <path
        className="fill-picture-dark/40 stroke-white"
        strokeWidth={2}
        strokeDasharray="5 4"
        strokeLinejoin="round"
        d="M22 8C25 15 39 15 42 8L55 16L61 31L51 35L49 31V57H15V31L13 35L3 31L9 16Z"
      />
      <path className="stroke-white" strokeWidth={4} strokeLinecap="round" d="M32 29V45M24 37H40" />
    </svg>
  );
}
