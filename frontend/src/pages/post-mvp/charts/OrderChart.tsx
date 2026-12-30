import { ColumnLabels } from "./ColumnLabels";
import { smoothPath } from "./scale";
import { Tooltip } from "./Tooltip";
import { columnMiddle, useColumn } from "./useColumn";

export interface OrderRow {
  id: string;
  name: string;
  /** One for every column, from 1. */
  places: number[];
  /** What stands behind each place, for example the points. */
  details: string[];
}

interface OrderChartProps {
  label: string;
  columns: { label: string; name: string }[];
  /** From the first at the end to the last. */
  rows: OrderRow[];
  chosenId: string;
  onChoose: (id: string) => void;
}

/** Who was in front of whom, and when it changed. One line is chosen, the others are around it. */
export function OrderChart({ label, columns, rows, chosenId, onChoose }: OrderChartProps) {
  const { column, events } = useColumn(columns.length);
  const chosen = rows.find(({ id }) => id === chosenId);
  const topOf = (place: number) => ((place - 0.5) / rows.length) * 100;
  const pathOf = ({ places }: OrderRow) =>
    smoothPath(places.map((place, index) => [columnMiddle(index, columns.length), topOf(place)]));

  return (
    <>
      {/* On a phone the chart needs the whole width, so the names are in a list above it. */}
      <select
        aria-label="Whom to follow"
        className="text-field mb-4 w-full cursor-pointer sm:hidden"
        value={chosenId}
        onChange={(event) => onChoose(event.target.value)}
      >
        {rows.map(({ id, name }, index) => (
          <option key={id} value={id}>
            {index + 1}. {name}
          </option>
        ))}
      </select>
      <div className="grid gap-x-2 sm:grid-cols-[1fr_auto]">
        <div
          role="group"
          aria-label={label}
          className="relative"
          style={{ height: `${rows.length * 2.25}rem` }}
          {...events}
        >
          {column !== null && (
            <span
              className="absolute inset-y-0 rounded-lg bg-primary-soft"
              style={{ left: `${(column / columns.length) * 100}%`, width: `${100 / columns.length}%` }}
            />
          )}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full fill-none"
            strokeLinecap="round"
          >
            {rows.map((row) => (
              <path
                key={row.id}
                d={pathOf(row)}
                className="stroke-primary-line stroke-2"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {chosen && (
              <path
                d={pathOf(chosen)}
                className="stroke-primary stroke-4"
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
          {rows
            .filter(({ id }) => id !== chosenId)
            .map((row) =>
              row.places.map((place, index) => (
                <span
                  key={`${row.id} ${index}`}
                  className="absolute size-2.5 -translate-1/2 rounded-full bg-primary-line ring-2 ring-surface"
                  style={{ left: `${columnMiddle(index, columns.length)}%`, top: `${topOf(place)}%` }}
                />
              )),
            )}
          {chosen?.places.map((place, index) => (
            <span
              key={index}
              className="absolute flex size-6 -translate-1/2 items-center justify-center rounded-full bg-primary text-xs font-semibold text-on-primary ring-2 ring-surface"
              style={{ left: `${columnMiddle(index, columns.length)}%`, top: `${topOf(place)}%` }}
            >
              {place}
            </span>
          ))}
          {column !== null && chosen && (
            <Tooltip left={columnMiddle(column, columns.length)} top={topOf(chosen.places[column] ?? 1)}>
              <p className="text-white/80">{columns[column]?.name}</p>
              <p className="font-semibold">{chosen.name}</p>
              <p>{chosen.details[column]}</p>
            </Tooltip>
          )}
        </div>
        <ol className="w-44 max-sm:hidden">
          {rows.map(({ id, name }, index) => (
            <li key={id} className="h-9">
              <button
                type="button"
                aria-pressed={id === chosenId}
                className="flex size-full cursor-pointer items-center gap-2 rounded-lg px-2 text-left text-sm transition-colors hover:bg-primary-soft aria-pressed:bg-primary-soft aria-pressed:font-semibold"
                onClick={() => onChoose(id)}
              >
                <span className="w-4 shrink-0 text-right text-muted tabular-nums">{index + 1}</span>
                <span className="truncate">{name}</span>
              </button>
            </li>
          ))}
        </ol>
        <ColumnLabels labels={columns.map((one) => one.label)} column={column} />
      </div>
    </>
  );
}
