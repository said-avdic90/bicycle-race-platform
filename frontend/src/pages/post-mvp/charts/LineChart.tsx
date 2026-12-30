import { ColumnLabels } from "./ColumnLabels";
import { straightPath, ticksUpTo } from "./scale";
import { Tooltip } from "./Tooltip";
import { columnMiddle, useColumn } from "./useColumn";

export interface Line {
  name: string;
  values: number[];
}

interface LineChartProps {
  label: string;
  columns: { label: string; name: string }[];
  /** Whom the chart is about, in color. */
  main: Line;
  /** Something to compare with, in gray. */
  other: Line;
  formatValue: (value: number) => string;
}

/** How two numbers grew, side by side. */
export function LineChart({ label, columns, main, other, formatValue }: LineChartProps) {
  const { column, events } = useColumn(columns.length);
  const ticks = ticksUpTo(Math.max(...main.values, ...other.values));
  const highest = ticks.at(-1) ?? 1;
  const pointsOf = (values: number[]) =>
    values.map((value, index): [number, number] => [
      columnMiddle(index, columns.length),
      100 - (value / highest) * 100,
    ]);
  const mainPath = straightPath(pointsOf(main.values));
  const [first, last] = [columnMiddle(0, columns.length), columnMiddle(columns.length - 1, columns.length)];

  return (
    <div>
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        <Key color="bg-primary" line={main} formatValue={formatValue} />
        <Key color="bg-control" line={other} formatValue={formatValue} />
      </ul>
      <div className="flex">
        <div aria-hidden="true" className="relative mr-2 w-10 text-right text-xs text-muted">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 tabular-nums"
              style={{ bottom: `${(tick / highest) * 100}%` }}
            >
              {formatValue(tick)}
            </span>
          ))}
        </div>
        <div role="group" aria-label={label} className="relative h-56 flex-1" {...events}>
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute inset-x-0 border-t border-line"
              style={{ bottom: `${(tick / highest) * 100}%` }}
            />
          ))}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible fill-none stroke-2"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path d={`${mainPath}L${last} 100L${first} 100Z`} className="fill-primary/10 stroke-none" />
            <path
              d={straightPath(pointsOf(other.values))}
              className="stroke-control"
              vectorEffect="non-scaling-stroke"
            />
            <path d={mainPath} className="stroke-primary" vectorEffect="non-scaling-stroke" />
          </svg>
          {column !== null && (
            <>
              <span
                className="absolute inset-y-0 w-px bg-control"
                style={{ left: `${columnMiddle(column, columns.length)}%` }}
              />
              <Dot color="bg-control" point={pointsOf(other.values)[column]} />
              <Dot color="bg-primary" point={pointsOf(main.values)[column]} />
              <Tooltip left={columnMiddle(column, columns.length)}>
                <p className="text-white/80">{columns[column]?.name}</p>
                {[main, other].map(({ name, values }) => (
                  <p key={name}>
                    <strong className="font-semibold">{formatValue(values[column] ?? 0)}</strong>{" "}
                    {name}
                  </p>
                ))}
              </Tooltip>
            </>
          )}
        </div>
      </div>
      <div className="ml-12">
        <ColumnLabels labels={columns.map((one) => one.label)} column={column} />
      </div>
    </div>
  );
}

interface KeyProps {
  color: string;
  line: Line;
  formatValue: (value: number) => string;
}

function Key({ color, line, formatValue }: KeyProps) {
  return (
    <li className="flex items-center gap-2">
      <span className={`h-0.75 w-5 rounded-full ${color}`} />
      <span className="text-muted">{line.name}</span>
      <span className="font-semibold tabular-nums">{formatValue(line.values.at(-1) ?? 0)}</span>
    </li>
  );
}

function Dot({ color, point = [0, 0] }: { color: string; point?: [number, number] }) {
  return (
    <span
      className={`absolute size-3 -translate-1/2 rounded-full ring-2 ring-surface ${color}`}
      style={{ left: `${point[0]}%`, top: `${point[1]}%` }}
    />
  );
}
