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

/** Every result and classification: one line with a position, a name, and one or two values. */
export function ResultTable<Row>({
  caption,
  nameTitle = "Name",
  valueTitles,
  rows,
  children,
}: ResultTableProps<Row>) {
  return (
    <div className="@container card-rows">
      <table className="w-full">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-line text-left text-sm text-muted">
            <th scope="col" className="w-10 py-2 pl-3 font-medium">
              <abbr title="Position" className="no-underline">
                #
              </abbr>
            </th>
            <th scope="col" className="px-1.5 py-2 last:pr-3 @md:px-3 font-medium">
              {nameTitle}
            </th>
            {valueTitles.map((title) => (
              <th key={title} scope="col" className="px-1.5 py-2 last:pr-3 @md:px-3 text-right font-medium">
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
                <tr className="border-b border-line last:border-0 hover:bg-page">
                  <td className="py-2 pl-3 align-baseline text-muted tabular-nums">{position}</td>
                  <th scope="row" className="px-1.5 py-2 last:pr-3 @md:px-3 text-left font-normal">
                    {name}
                  </th>
                  {values.map((value, index) => (
                    <td
                      key={valueTitles[index]}
                      className="px-1.5 py-2 last:pr-3 @md:px-3 text-right align-baseline whitespace-nowrap tabular-nums"
                    >
                      {value}
                    </td>
                  ))}
                </tr>
                {details && (
                  <tr className="border-b border-line last:border-0">
                    <td colSpan={2 + valueTitles.length}>{details}</td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function RiderName({ entry }: { entry: EntrySummary }) {
  return (
    <RowName
      name={<RiderLink id={entry.rider_id} name={entry.rider_name} />}
      detail={<TeamLink id={entry.team_id} name={entry.team_name} />}
    />
  );
}

/** In one line, if the table around it is wide enough. */
export function RowName({ name, detail }: { name: ReactNode; detail: ReactNode }) {
  return (
    <>
      <span className="font-medium">{name}</span>
      {detail && (
        <span className="block text-sm text-muted @md:ml-2 @md:inline [&_a]:no-underline [&_a]:hover:underline">
          {detail}
        </span>
      )}
    </>
  );
}
