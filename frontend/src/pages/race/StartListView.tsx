import type { EditionDetails } from "../../api/races";
import { Avatar } from "../../components/Avatar";
import { EmptyMessage } from "../../components/Messages";
import { QuietLink, RiderLink, TeamLink } from "../../components/ProfileLinks";
import { type Statistic, Statistics } from "../../components/Statistics";
import { countRiders, formatExit } from "../../format";
import { useCurrentEdition } from "./RacePage";

type Row = EditionDetails["start_list"][number];

export function StartListView() {
  const { start_list: startList, type } = useCurrentEdition();
  const teams = Map.groupBy(startList, (row) => row.entry.team_id);
  const leftCount = countLeft(startList);

  if (startList.length === 0) {
    return <EmptyMessage>The start list is not known yet.</EmptyMessage>;
  }
  const statistics: Statistic[] = [
    ["Teams", teams.size],
    ["Riders", startList.length],
  ];
  if (leftCount > 0) {
    statistics.push(["Left the race", leftCount]);
  }
  return (
    <>
      <Statistics items={statistics} />
      <ul className="mt-6 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[...teams].map(([teamId, rows]) => (
          <TeamCard key={teamId} teamId={teamId} rows={rows} raceType={type} />
        ))}
      </ul>
    </>
  );
}

interface TeamCardProps {
  teamId: number;
  rows: Row[];
  raceType: EditionDetails["type"];
}

function TeamCard({ teamId, rows, raceType }: TeamCardProps) {
  const name = rows[0]?.entry.team_name ?? "";
  const leftCount = countLeft(rows);

  return (
    <li className="card">
      <div className="flex items-center gap-3 border-b border-line p-4">
        <Avatar name={name} className="size-11 rounded-xl bg-primary-soft text-primary" />
        <div className="leading-tight">
          <h2 className="font-semibold">
            <QuietLink>
              <TeamLink id={teamId} name={name} />
            </QuietLink>
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {countRiders(rows.length)}
            {leftCount > 0 && ` · ${leftCount} out`}
          </p>
        </div>
      </div>
      <ul className="grid gap-2 p-4">
        {rows.map((row) => (
          <Rider key={row.entry.id} row={row} raceType={raceType} />
        ))}
      </ul>
    </li>
  );
}

function Rider({ row, raceType }: { row: Row; raceType: EditionDetails["type"] }) {
  const { entry, left_with_status: status } = row;

  return (
    <li className="flex items-start gap-3">
      <span
        className={`w-9 shrink-0 rounded-md py-0.5 text-center text-sm font-semibold tabular-nums ${
          status ? "bg-quiet text-muted" : "bg-primary-soft text-primary"
        }`}
      >
        {entry.bib_number}
      </span>
      <div className={status ? "text-muted" : ""}>
        <QuietLink>
          <RiderLink id={entry.rider_id} name={entry.rider_name} />
        </QuietLink>
        {status && (
          <p className="mt-0.5 w-fit rounded-md bg-quiet px-2 py-0.5 text-xs font-medium">
            {formatExit(raceType, status, row.left_on_stage)}
          </p>
        )}
      </div>
    </li>
  );
}

function countLeft(rows: Row[]): number {
  return rows.filter((row) => row.left_with_status !== null).length;
}
