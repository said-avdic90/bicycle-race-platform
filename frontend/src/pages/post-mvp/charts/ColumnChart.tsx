interface ColumnChartProps {
  columns: { label: string; note?: string; value: number }[];
  /** The one the chart is about. Without it, all columns are equal. */
  mainLabel?: string;
  isTall?: boolean;
}

/** A few numbers in a fixed order, for example by year. Each one stands on its column. */
export function ColumnChart({ columns, mainLabel, isTall = false }: ColumnChartProps) {
  const highest = Math.max(...columns.map(({ value }) => value), 1);

  return (
    <ul className="flex">
      {columns.map(({ label, note, value }) => (
        <li key={label} className="flex flex-1 flex-col items-center text-center">
          <span
            className={`flex w-full flex-col items-center justify-end gap-1 border-b border-control ${isTall ? "h-60" : "h-40"}`}
          >
            <span className="text-sm font-semibold tabular-nums">{value}</span>
            <span
              className={`w-6 rounded-t-sm ${
                mainLabel === undefined || mainLabel === label ? "bg-primary" : "bg-primary-line"
              }`}
              // The highest column leaves room for its number.
              style={{ height: `calc((100% - 1.5rem) * ${value / highest})` }}
            />
          </span>
          <span className="mt-2 min-h-8 px-0.5 text-xs text-muted">
            {label}
            {note && <span className="block">{note}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
