import type { ReactNode } from "react";

import type { EntrySummary, GapRow } from "../api/races";
import { formatGap } from "../format";
import { Avatar } from "./Avatar";
import { RiderLink, TeamLink } from "./ProfileLinks";

/** How many stand out as large tiles. */
const PODIUM_SIZE = 3;

interface TopTenProps {
  rows: GapRow[];
  /** Guests cannot open profiles. */
  hasLinks: boolean;
}

/** The first ten riders of a stage: three large tiles, and the others in a list next to them. */
export function TopTen({ rows, hasLinks }: TopTenProps) {
  const others = rows.slice(PODIUM_SIZE);

  return (
    <div className="@container">
      <div className={`grid gap-x-8 gap-y-2 ${others.length > 0 ? "@3xl:grid-cols-2" : ""}`}>
        <ol className="grid gap-2">
          {rows.slice(0, PODIUM_SIZE).map((row) => (
            <PodiumTile key={row.entry.id} row={row} hasLinks={hasLinks} />
          ))}
        </ol>
        {others.length > 0 && (
          <ol start={PODIUM_SIZE + 1} className="grid">
            {others.map((row, index) => (
              <OtherRider
                key={row.entry.id}
                row={row}
                hasSameGap={row.gap_seconds === rows[PODIUM_SIZE + index - 1]?.gap_seconds}
                hasLinks={hasLinks}
              />
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function PodiumTile({ row, hasLinks }: { row: GapRow; hasLinks: boolean }) {
  const { position, entry, gap_seconds: gapSeconds } = row;
  const isFirst = position === 1;

  return (
    <li
      className={`flex items-center gap-3 rounded-xl border px-3 @md:gap-4 @md:px-4 ${
        isFirst ? "border-accent bg-accent-soft py-4 @md:py-5" : "border-line bg-page py-3"
      }`}
    >
      <span
        className={`w-4 text-center font-semibold tabular-nums ${isFirst ? "text-2xl" : "text-lg"}`}
      >
        {position}
      </span>
      <Avatar
        name={entry.rider_name}
        className={`rounded-full ${
          isFirst
            ? "size-11 bg-accent text-on-accent @md:size-14 @md:text-lg"
            : "size-9 bg-primary-soft text-sm text-primary @md:size-11 @md:text-base"
        }`}
      />
      <div className="min-w-0 grow">
        <p
          className={`leading-tight font-semibold ${isFirst ? "text-lg @md:text-xl" : "@md:text-lg"}`}
        >
          <RiderText entry={entry} hasLinks={hasLinks} />
        </p>
        <p className="text-sm text-muted">
          <TeamText entry={entry} hasLinks={hasLinks} />
        </p>
      </div>
      <span className={`font-semibold tabular-nums ${isFirst ? "text-xl @md:text-2xl" : "@md:text-lg"}`}>
        {formatGap(gapSeconds)}
      </span>
    </li>
  );
}

interface OtherRiderProps {
  row: GapRow;
  /** Riders of one group follow each other with the same gap, so only the first one stands out. */
  hasSameGap: boolean;
  hasLinks: boolean;
}

function OtherRider({ row, hasSameGap, hasLinks }: OtherRiderProps) {
  const { position, entry, gap_seconds: gapSeconds } = row;

  return (
    <li className="flex items-center gap-3 border-b border-line py-2 last:border-0">
      <span className="w-5 text-right text-muted tabular-nums">{position}</span>
      <Avatar
        name={entry.rider_name}
        className="size-8 rounded-full bg-quiet text-xs text-ink"
      />
      <p className="min-w-0 grow leading-tight">
        <span className="font-medium">
          <RiderText entry={entry} hasLinks={hasLinks} />
        </span>
        <span className="block text-sm text-muted @md:ml-2 @md:inline">
          <TeamText entry={entry} hasLinks={hasLinks} />
        </span>
      </p>
      <span className={`tabular-nums ${hasSameGap ? "text-muted" : "font-semibold"}`}>
        {formatGap(gapSeconds)}
      </span>
    </li>
  );
}

interface EntryTextProps {
  entry: EntrySummary;
  hasLinks: boolean;
}

function RiderText({ entry, hasLinks }: EntryTextProps) {
  return hasLinks ? (
    <QuietLink>
      <RiderLink id={entry.rider_id} name={entry.rider_name} />
    </QuietLink>
  ) : (
    entry.rider_name
  );
}

function TeamText({ entry, hasLinks }: EntryTextProps) {
  return hasLinks ? (
    <QuietLink>
      <TeamLink id={entry.team_id} name={entry.team_name} />
    </QuietLink>
  ) : (
    entry.team_name
  );
}

/** Every name here is a link, so the lines under them would only be noise. */
function QuietLink({ children }: { children: ReactNode }) {
  return <span className="[&_a]:no-underline [&_a]:hover:underline">{children}</span>;
}
