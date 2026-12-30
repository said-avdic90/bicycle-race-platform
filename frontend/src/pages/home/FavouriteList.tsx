import type { ReactNode } from "react";
import { Link } from "react-router";

import {
  type FavouriteStanding,
  useFavourites,
  useIsFan,
} from "../../api/favourites";
import type { EditionSummary } from "../../api/races";
import { REFRESH_MS } from "../../api/refresh";
import { Avatar } from "../../components/Avatar";
import { DateTile } from "../../components/DateTile";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { RaceLink } from "../../components/ProfileLinks";
import { StageState } from "../../components/StageState";
import {
  describeNoResult,
  formatDate,
  formatDateRange,
  formatExit,
  formatPlace,
  formatStageOf,
} from "../../format";

/** What a fan has saved, with the latest official standing. */
export function FavouriteList() {
  return (
    useIsFan() && (
      <section aria-label="Your favourites">
        <h2 className="mb-3 text-xl font-semibold">Your favourites</h2>
        <FavouriteCards />
      </section>
    )
  );
}

function FavouriteCards() {
  const favourites = useFavourites(REFRESH_MS);

  if (favourites.isPending) {
    return <LoadingMessage>Loading your favourites…</LoadingMessage>;
  }
  if (favourites.isLoadingError) {
    return <ErrorMessage error={favourites.error} />;
  }
  const { riders, teams, races } = favourites.data;
  if (riders.length + teams.length + races.length === 0) {
    return (
      <EmptyMessage>
        Nothing saved yet. Use the star on the page of a rider, a team or a race.
      </EmptyMessage>
    );
  }
  return (
    <ul className="grid grid-cols-[repeat(auto-fit,minmax(17rem,1fr))] gap-3">
      {riders.map(({ rider, team, standing }) => (
        <Favourite
          key={`rider-${rider.id}`}
          to={`/riders/${rider.id}`}
          name={rider.name}
          sign={<Initials name={rider.name} shape="rounded-full" place={standing?.place} />}
          detail={team?.name}
          {...describeStanding(standing, "General classification")}
        />
      ))}
      {teams.map(({ team, standing }) => (
        <Favourite
          key={`team-${team.id}`}
          to={`/teams/${team.id}`}
          name={team.name}
          sign={<Initials name={team.name} shape="rounded-xl" place={standing?.place} />}
          detail="Team"
          {...describeStanding(standing, "Team classification")}
        />
      ))}
      {races.map((edition) => (
        <Favourite
          key={`race-${edition.race_id}`}
          to={`/races/${edition.id}`}
          name={`${edition.name} ${edition.year}`}
          sign={<DateTile date={edition.start_date} />}
          detail={formatDateRange(edition.start_date, edition.end_date)}
          text={<RaceState edition={edition} />}
        />
      ))}
    </ul>
  );
}

interface FavouriteProps {
  to: string;
  name: string;
  /** Stands before the name: the initials, or the date of a race. */
  sign: ReactNode;
  detail?: string;
  place?: number | null;
  text: ReactNode;
}

function Favourite({ to, name, sign, detail, place, text }: FavouriteProps) {
  return (
    <li className="card relative flex flex-col transition hover:border-control hover:shadow-md">
      <div className="flex items-center gap-3 p-4">
        {sign}
        <div className="grow leading-tight">
          <h3 className="font-semibold">
            {/* The link covers the whole card. */}
            <Link to={to} className="after:absolute after:inset-0">
              {name}
            </Link>
          </h3>
          <p className="mt-0.5 text-sm text-muted">{detail}</p>
        </div>
        {place && <p className="text-3xl font-semibold">{formatPlace(place)}</p>}
      </div>
      <div className="grow border-t border-line px-4 py-3 text-sm text-muted">{text}</div>
    </li>
  );
}

interface InitialsProps {
  name: string;
  shape: string;
  place: number | null | undefined;
}

/** In yellow for whoever is first, like everywhere else. */
function Initials({ name, shape, place }: InitialsProps) {
  const color = place === 1 ? "bg-accent text-on-accent" : "bg-primary-soft text-primary";

  return <Avatar name={name} className={`size-13 ${shape} ${color}`} />;
}

function RaceState({ edition }: { edition: EditionSummary }) {
  const { next_stage: stage } = edition;

  return stage ? (
    <>
      <StageState state={stage.state} isSmall />
      <p className="mt-1">{formatStageOf(edition, stage)}</p>
    </>
  ) : (
    <p>Finished</p>
  );
}

function describeStanding(
  standing: FavouriteStanding | null,
  classification: string,
): Pick<FavouriteProps, "text" | "place"> {
  if (!standing) {
    return { text: "Not in any race yet" };
  }
  const { edition, place } = standing;
  return {
    text: (
      <>
        <p className="font-medium text-ink">
          <RaceLink edition={edition} />
        </p>
        <p>{explainPlace(standing, classification)}</p>
      </>
    ),
    place,
  };
}

function explainPlace(standing: FavouriteStanding, classification: string): string {
  const { edition, place, after_stage: afterStage, left_with_status: status } = standing;

  if (status) {
    return formatExit(edition.type, status, standing.left_on_stage);
  }
  if (afterStage === 0) {
    return edition.status === "upcoming"
      ? `Starts on ${formatDate(edition.start_date)}`
      : describeNoResult(edition);
  }
  if (edition.type === "one_day") {
    return "One-day race";
  }
  return place === null
    ? `No place in the ${classification.toLowerCase()}`
    : `${classification} after stage ${afterStage}`;
}
