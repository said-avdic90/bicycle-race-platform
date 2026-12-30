import { Avatar } from "../../../components/Avatar";
import { Icon } from "../../../components/Icon";
import { type League, type Row, standingsOf } from "./standings";
import { formatCount } from "../numbers";

interface LeagueTableProps {
  league: League;
  roundPoints: number | null;
}

/** Everyone in a league of friends, or the first three and you in a global one. */
export function LeagueTable({ league, roundPoints }: LeagueTableProps) {
  const rows = standingsOf(league, roundPoints);

  return (
    <div className="card overflow-hidden lg:row-span-3">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4">
        <h3 className="text-lg font-semibold wrap-anywhere">{league.name}</h3>
        {league.inviteCode && (
          <p className="text-sm text-muted">
            Invite friends with{" "}
            <span className="rounded-md bg-quiet px-2 py-1 font-semibold text-ink">
              {league.inviteCode}
            </span>
          </p>
        )}
      </div>
      <table className="w-full">
        <thead>
          <tr className="border-y border-line text-left text-sm text-muted">
            <th className="py-2 pl-4 font-medium">Place</th>
            <th className="px-2 py-2 font-medium">Fan</th>
            <th className="px-2 py-2 text-right font-medium">Round</th>
            <th className="py-2 pr-4 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <FanRow key={row.name} row={row} />
          ))}
        </tbody>
      </table>
      {league.memberCount === 1 && (
        <p className="border-t border-line p-4 text-sm text-muted">
          Nobody else is here yet. Friends join with the invite code.
        </p>
      )}
    </div>
  );
}

function FanRow({ row }: { row: Row }) {
  return (
    <tr
      className={`border-b border-line last:border-0 ${row.isYou ? "bg-accent-soft font-semibold" : ""}`}
    >
      <td className="py-2.5 pl-4 tabular-nums">
        <span className="flex flex-wrap items-center gap-x-1.5">
          {formatCount(row.place)}
          <Change places={row.change} />
        </span>
      </td>
      <td className="px-2 py-2.5">
        <span className="flex items-center gap-2">
          <Avatar
            name={row.name}
            className={`size-8 rounded-full text-xs max-sm:hidden ${row.isYou ? "bg-accent text-on-accent" : "bg-quiet text-ink"}`}
          />
          {row.name}
        </span>
      </td>
      <td className="px-2 py-2.5 text-right tabular-nums">
        {row.roundPoints === null ? "–" : `+${row.roundPoints}`}
      </td>
      <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">{row.points}</td>
    </tr>
  );
}

/** Since the last round. Nothing for whoever kept their place. */
function Change({ places }: { places: number }) {
  if (places === 0) {
    return null;
  }
  const isUp = places > 0;
  return (
    <span
      className={`flex items-center text-xs font-semibold ${isUp ? "text-success" : "text-danger"}`}
    >
      <span className={`*:size-4 ${isUp ? "" : "rotate-180"}`}>
        <Icon name="arrow-up" />
      </span>
      <span className="sr-only">{isUp ? "Up" : "Down"} </span>
      {formatCount(Math.abs(places))}
    </span>
  );
}
