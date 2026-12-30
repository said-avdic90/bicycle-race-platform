import type { ReactNode } from "react";

interface TooltipProps {
  /** In percent of the chart. */
  left: number;
  top?: number;
  children: ReactNode;
}

/** What the chart shows at one place. It never leaves the chart and never catches the pointer. */
export function Tooltip({ left, top = 0, children }: TooltipProps) {
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute z-10 w-48 -translate-x-1/2 -translate-y-full rounded-lg bg-header px-3 py-2 text-sm text-white shadow-lg"
      style={{ left: `clamp(6rem, ${left}%, 100% - 6rem)`, top: `calc(${top}% - 0.75rem)` }}
    >
      {children}
    </div>
  );
}
