import { type ReactNode, useState } from "react";

import { Icon } from "../../components/Icon";

export interface TableColumn<Row> {
  title: string;
  /** What the rows are sorted by. Without it the column cannot be sorted. */
  sortValue?: (row: Row) => number | string;
  /** Numbers start with the highest, except for places and gaps, where less is better. */
  lowestFirst?: boolean;
  isNumber?: boolean;
  /** Left out where there is no room. */
  hidden?: "on phones" | "on tablets";
  cell: (row: Row) => ReactNode;
}

interface SortableTableProps<Row> {
  caption: string;
  columns: TableColumn<Row>[];
  rows: Row[];
  /** How many of the sorted rows to show. All of them without it. */
  rowsShown?: number;
  keyOf: (row: Row) => string;
}

const HIDDEN = { "on phones": "max-sm:hidden", "on tablets": "max-lg:hidden" };

/** A table that starts in the given order and sorts by any column with a value. */
export function SortableTable<Row>(props: SortableTableProps<Row>) {
  const { caption, columns, rows, rowsShown, keyOf } = props;
  const [sorted, setSorted] = useState<{ title: string; isUp: boolean } | null>(null);
  const sortValue = columns.find(({ title }) => title === sorted?.title)?.sortValue;
  const shown =
    sorted && sortValue
      ? rows.toSorted((a, b) => compare(sortValue(a), sortValue(b)) * (sorted.isUp ? 1 : -1))
      : rows;

  function sortBy({ title, lowestFirst = false }: TableColumn<Row>) {
    setSorted({ title, isUp: sorted?.title === title ? !sorted.isUp : lowestFirst });
  }

  return (
    <div className="card-rows overflow-x-auto">
      <table className="w-full">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-left text-sm text-muted">
            {columns.map((column) => {
              const isSorted = sorted?.title === column.title;
              return (
                <th
                  key={column.title}
                  scope="col"
                  aria-sort={isSorted ? (sorted.isUp ? "ascending" : "descending") : undefined}
                  className={`px-2 py-2 font-medium first:pl-4 last:pr-4 ${classOf(column)}`}
                >
                  {column.sortValue ? (
                    <button
                      type="button"
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-md hover:text-ink ${column.isNumber ? "flex-row-reverse" : ""} ${isSorted ? "font-semibold text-ink" : ""}`}
                      onClick={() => sortBy(column)}
                    >
                      {column.title}
                      <span
                        className={`transition-transform *:size-3.5 ${isSorted ? "" : "opacity-0"} ${isSorted && !sorted.isUp ? "rotate-180" : ""}`}
                      >
                        <Icon name="arrow-up" />
                      </span>
                    </button>
                  ) : (
                    column.title
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {shown.slice(0, rowsShown).map((row) => (
            <tr key={keyOf(row)} className="border-b border-line last:border-0 hover:bg-page">
              {columns.map((column) => (
                <td key={column.title} className={`px-2 py-2 first:pl-4 last:pr-4 ${classOf(column)}`}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function classOf<Row>({ isNumber = false, hidden }: TableColumn<Row>): string {
  return `${isNumber ? "text-right whitespace-nowrap tabular-nums" : ""} ${hidden ? HIDDEN[hidden] : ""}`;
}

function compare(a: number | string, b: number | string): number {
  return typeof a === "number" && typeof b === "number"
    ? a - b
    : String(a).localeCompare(String(b));
}
