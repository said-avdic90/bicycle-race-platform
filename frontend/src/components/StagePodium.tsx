import type { ResultRow, StageDetails } from "../api/races";
import { formatGap, formatTime } from "../format";
import { Avatar } from "./Avatar";
import { QuietLink, RiderLink, TeamLink } from "./ProfileLinks";
import { StageCourse } from "./StageCourse";

const PODIUM_SIZE = 3;

interface StagePodiumProps {
  stage: StageDetails;
  /** When the stage arrived, in milliseconds. */
  updatedAt: number;
}

/** The first three of an official stage, above the profile they rode. */
export function StagePodium({ stage, updatedAt }: StagePodiumProps) {
  // Empty only if nobody finished the stage.
  const podium = stage.results
    .filter((row) => row.position !== null && row.position <= PODIUM_SIZE)
    .map((row) =>
      row.position === 1 ? (
        <Winner key={row.entry.id} row={row} />
      ) : (
        <NextRider key={row.entry.id} row={row} />
      ),
    );

  return (
    <section aria-label="Podium" className="mb-8 overflow-hidden rounded-2xl bg-header text-white">
      {podium.length > 0 && (
        <ol className="grid items-center gap-x-10 gap-y-3 p-5 sm:p-6 md:grid-cols-[3fr_2fr]">
          {podium}
        </ol>
      )}
      <StageCourse
        stage={stage}
        waypoints={stage.waypoints}
        progress={null}
        updatedAt={updatedAt}
        background="dark"
      />
    </section>
  );
}

function Winner({ row }: { row: ResultRow }) {
  const { entry, time_seconds: timeSeconds } = row;

  return (
    <li className="flex items-center gap-4 max-md:mb-2 md:row-span-2">
      <Avatar
        name={entry.rider_name}
        className="size-14 rounded-full bg-accent text-xl text-on-accent sm:size-20 sm:text-2xl"
      />
      <div>
        <p className="text-sm text-white/75">Won by</p>
        <p className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
          <QuietLink>
            <RiderLink id={entry.rider_id} name={entry.rider_name} />
          </QuietLink>
        </p>
        <p className="mt-1 text-white/75">
          <QuietLink>
            <TeamLink id={entry.team_id} name={entry.team_name} />
          </QuietLink>
          {timeSeconds !== null && <span className="tabular-nums"> · {formatTime(timeSeconds)}</span>}
        </p>
      </div>
    </li>
  );
}

function NextRider({ row }: { row: ResultRow }) {
  const { entry, position, gap_seconds: gapSeconds } = row;

  return (
    <li className="flex items-center gap-3 rounded-xl bg-header-soft px-4 py-2.5">
      <span className="font-semibold tabular-nums">{position}</span>
      <Avatar name={entry.rider_name} className="size-9 rounded-full bg-header text-sm" />
      <p className="min-w-0 grow leading-tight">
        <span className="font-semibold">
          <QuietLink>
            <RiderLink id={entry.rider_id} name={entry.rider_name} />
          </QuietLink>
        </span>
        <span className="block text-sm text-white/75">
          <QuietLink>
            <TeamLink id={entry.team_id} name={entry.team_name} />
          </QuietLink>
        </span>
      </p>
      {gapSeconds !== null && (
        <span className="font-semibold tabular-nums">{formatGap(gapSeconds)}</span>
      )}
    </li>
  );
}
