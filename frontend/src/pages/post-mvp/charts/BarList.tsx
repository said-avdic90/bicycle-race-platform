import type { ReactNode } from "react";

export interface Bar {
  id: string;
  name: ReactNode;
  value: number;
  /** The number at the end of the bar. */
  text: string;
  /** What is usual, as a line across the bar. */
  usual?: number;
}

interface BarListProps {
  bars: Bar[];
  highest: number;
  /** What the line across the bars means. */
  usualName?: string;
}

/** Values next to each other, from one common start. */
export function BarList({ bars, highest, usualName }: BarListProps) {
  const widthOf = (value: number) => `${highest > 0 ? (value / highest) * 100 : 0}%`;

  return (
    <>
      <ul className="grid gap-3">
        {bars.map(({ id, name, value, text, usual }) => (
          <li
            key={id}
            className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_2.75rem] items-center gap-3 text-sm"
          >
            <span className="min-w-0">{name}</span>
            <span className="relative h-3.5 rounded-r-sm bg-quiet">
              <span
                className="absolute inset-y-0 left-0 rounded-r-sm bg-primary"
                style={{ width: widthOf(value) }}
              />
              {usual !== undefined && (
                <span
                  className="absolute -inset-y-1 w-0.75 -translate-x-1/2 rounded-full bg-ink ring-1 ring-surface"
                  style={{ left: widthOf(usual) }}
                />
              )}
            </span>
            <span className="text-right font-semibold tabular-nums">{text}</span>
          </li>
        ))}
      </ul>
      {usualName && (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted">
          <span className="h-4 w-0.75 rounded-full bg-ink" />
          {usualName}
        </p>
      )}
    </>
  );
}
