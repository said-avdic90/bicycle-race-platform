const MOST_TICKS = 5;

/** Round numbers from zero to just above the highest value: 0, 200, 400 for 390. */
export function ticksUpTo(highest: number): number[] {
  const rough = Math.max(highest, 1) / MOST_TICKS;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, ([1, 2, 5, 10].find((one) => one * power >= rough) ?? 10) * power);
  return Array.from({ length: Math.ceil(highest / step) + 1 }, (_, index) => index * step);
}

type Point = [left: number, top: number];

export function straightPath(points: Point[]): string {
  return points.map(([left, top], index) => `${index === 0 ? "M" : "L"}${left} ${top}`).join("");
}

/** Flat at every point, so that a line changes its place between two columns and not at one. */
export function smoothPath(points: Point[]): string {
  return points
    .map(([left, top], index) => {
      const before = points[index - 1];
      if (!before) {
        return `M${left} ${top}`;
      }
      const middle = (before[0] + left) / 2;
      return `C${middle} ${before[1]} ${middle} ${top} ${left} ${top}`;
    })
    .join("");
}
