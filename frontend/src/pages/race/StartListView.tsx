import { EmptyMessage } from "../../components/Messages";
import { RESULT_STATUS_NAMES } from "../../format";
import { useCurrentEdition } from "./RacePage";

export function StartListView() {
  const { start_list: startList, type } = useCurrentEdition();
  const teams = Map.groupBy(startList, (row) => row.entry.team_name);

  if (startList.length === 0) {
    return <EmptyMessage>The start list is not known yet.</EmptyMessage>;
  }
  return (
    <>
      <p className="mb-4 text-slate-600">
        {startList.length} riders in {teams.size} teams
      </p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {[...teams].map(([teamName, rows]) => (
          <li key={teamName} className="rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-2 font-semibold">{teamName}</h2>
            <ul className="grid gap-1">
              {rows.map((row) => (
                <li key={row.entry.id} className="flex gap-3">
                  <span className="w-8 text-right text-slate-600 tabular-nums">
                    {row.entry.bib_number}
                  </span>
                  <span>
                    {row.entry.rider_name}
                    {row.left_with_status && (
                      <span className="block text-sm font-medium text-slate-600">
                        {RESULT_STATUS_NAMES[row.left_with_status]}
                        {type === "multi_stage" && `, stage ${row.left_on_stage}`}
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </>
  );
}
