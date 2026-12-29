import { Fragment, type ReactNode } from "react";

import type { EntrySummary } from "../api/races";
import { RiderLink, TeamLink } from "./ProfileLinks";

interface ResultTableProps<Row> {
  caption: string;
  nameTitle?: string;
  /** Titles of the columns after the position and the name. */
  valueTitles: string[];
  rows: Row[];
  children: (row: Row) => {
    key: number | string;
    position: ReactNode;
    name: ReactNode;
    values: ReactNode[];
    /** Shown under the row, over its whole width. */
    details?: ReactNode;
  };
}

/** Every result and classification: a position, a name, and one or two values. */
export function ResultTable<Row>({
  caption,
  nameTitle = "Name",
  valueTitles,
  rows,
  children,
}: ResultTableProps<Row>) {
  return (
    <table className="w-full rounded-lg bg-white">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr className="border-b-2 border-slate-300 text-left text-sm text-slate-600">
          <th scope="col" className="w-10 py-2 pl-3 font-medium">
            <abbr title="Position" className="no-underline">
              #
            </abbr>
          </th>
          <th scope="col" className="px-3 py-2 font-medium">
            {nameTitle}
          </th>
          {valueTitles.map((title) => (
            <th key={title} scope="col" className="px-3 py-2 text-right font-medium">
              {title}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => {
          const { key, position, name, values, details } = children(row);
          return (
            <Fragment key={key}>
              <tr className="border-b border-slate-200 last:border-0">
                <td className="py-2 pl-3 align-top tabular-nums">{position}</td>
                <th scope="row" className="px-3 py-2 text-left font-normal">
                  {name}
                </th>
                {values.map((value, index) => (
                  <td
                    key={valueTitles[index]}
                    className="px-3 py-2 text-right align-top tabular-nums"
                  >
                    {value}
                  </td>
                ))}
              </tr>
              {details && (
                <tr className="border-b border-slate-200 last:border-0">
                  <td colSpan={2 + valueTitles.length}>{details}</td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}

export function RiderName({ entry }: { entry: EntrySummary }) {
  return (
    <>
      <span className="font-medium">
        <RiderLink id={entry.rider_id} name={entry.rider_name} />
      </span>
      <span className="block text-sm text-slate-600">
        <TeamLink id={entry.team_id} name={entry.team_name} />
      </span>
    </>
  );
}
