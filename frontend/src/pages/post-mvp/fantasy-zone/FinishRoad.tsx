const WIDTH = 640;
const HEIGHT = 600;
const HORIZON = 150;

const CHECKS = Array.from({ length: 16 }, (_, index) => index);

/** A drawing of the last metres before the finish, on which the predicted riders stand. */
export function FinishRoad() {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      // The finish always stays in the picture.
      preserveAspectRatio="xMidYMin slice"
      className="absolute inset-0 size-full"
    >
      <path className="fill-picture-sky" d={`M0 0H${WIDTH}V${HORIZON}H0Z`} />
      <circle cx={468} cy={52} r={24} className="fill-accent" />
      <path
        className="fill-white"
        d="M96 78a14 14 0 0 1 14-14 20 20 0 0 1 37-4 16 16 0 0 1 25 18zM526 96a10 10 0 0 1 10-10 15 15 0 0 1 28-3 12 12 0 0 1 19 13z"
      />
      <path
        className="fill-picture-hills"
        d={`M0 ${HORIZON}V118C50 96 96 92 142 112C186 84 236 88 280 124C340 100 392 96 440 116C500 82 570 88 640 114V${HORIZON}Z`}
      />
      <path
        className="fill-picture-coast"
        d={`M0 ${HORIZON + 14}V138C70 124 130 128 190 142C300 130 380 134 460 142C520 126 590 128 640 136V${HORIZON + 14}Z`}
      />
      <path className="fill-picture-grass" d={`M0 ${HORIZON}H${WIDTH}V${HEIGHT}H0Z`} />
      <path className="fill-picture-road" d={`M246 ${HORIZON}H394L800 ${HEIGHT}H-160Z`} />
      <path
        className="fill-none stroke-white"
        strokeWidth={4}
        d={`M246 ${HORIZON}L-160 ${HEIGHT}M394 ${HORIZON}L800 ${HEIGHT}`}
      />
      <path
        className="fill-white/60"
        d="M318 196h4l1 26h-6zM316 246h8l1 38h-10zM314 316h12l2 52h-16zM311 408h18l2 68h-22zM307 520h26l3 80h-32z"
      />
      {CHECKS.map((index) => (
        <path
          key={index}
          className={index % 2 === 0 ? "fill-white" : "fill-picture-dark"}
          d={`M${240 + index * 10} ${HORIZON + 6}h10v8h-10zM${250 + ((index * 10) % 150)} ${HORIZON + 14}h10v8h-10z`}
        />
      ))}
      <path className="fill-picture-dark" d="M224 40h12v126h-12zM404 40h12v126h-12z" />
      <path className="fill-picture-dark" d="M216 34h208v44H216z" />
      <path className="fill-accent" d="M216 78h208v5H216z" />
      <text
        x={WIDTH / 2}
        y={64}
        textAnchor="middle"
        className="fill-white text-[24px] font-semibold tracking-[0.3em]"
      >
        FINISH
      </text>
    </svg>
  );
}
