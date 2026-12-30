import { formatDay, formatShortMonth } from "../format";

/** The day a race starts, next to its full date in the text. */
export function DateTile({ date }: { date: string | null }) {
  return (
    <p
      aria-hidden="true"
      className="w-14 shrink-0 self-start rounded-lg bg-primary-soft py-1.5 text-center leading-tight text-primary"
    >
      <span className="block text-xs">{date ? formatShortMonth(date) : "Day"}</span>
      <span className="block text-xl font-semibold">{date ? formatDay(date) : "–"}</span>
    </p>
  );
}
