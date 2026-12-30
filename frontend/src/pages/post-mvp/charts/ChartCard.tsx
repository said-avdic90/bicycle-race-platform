import { type ReactNode, useId, useState } from "react";

export interface ChartData {
  titles: string[];
  rows: (string | number)[][];
}

interface ChartCardProps {
  title: string;
  text: string;
  /** The same numbers as in the chart, for everyone who would rather read them. */
  data: ChartData;
  className?: string;
  children: ReactNode;
}

/** A chart with its title. Every chart can also be read as a table. */
export function ChartCard({ title, text, data, className = "", children }: ChartCardProps) {
  const [showsTable, setShowsTable] = useState(false);
  const id = useId();

  return (
    <section aria-labelledby={id} className={`card min-w-0 p-4 sm:p-5 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 id={id} className="text-lg font-semibold">
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-muted">{text}</p>
        </div>
        <button
          type="button"
          className="button-link shrink-0"
          aria-label={`${showsTable ? "Chart" : "Table"}: ${title}`}
          onClick={() => setShowsTable(!showsTable)}
        >
          {showsTable ? "Chart" : "Table"}
        </button>
      </div>
      {showsTable ? <DataTable caption={title} data={data} /> : children}
    </section>
  );
}

function DataTable({ caption, data }: { caption: string; data: ChartData }) {
  return (
    <div className="max-h-96 overflow-auto">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-left text-muted">
            {data.titles.map((title) => (
              <th key={title} scope="col" className="py-2 pr-4 font-medium">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, index) => (
            <tr key={index} className="border-b border-line last:border-0">
              {row.map((value, column) => (
                <td key={data.titles[column]} className="py-2 pr-4 tabular-nums">
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
