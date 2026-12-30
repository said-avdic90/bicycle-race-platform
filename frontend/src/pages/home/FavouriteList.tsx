import type { ReactNode } from "react";
import { Link } from "react-router";

import {
  type FavouriteStanding,
  useFavourites,
  useIsFan,
} from "../../api/favourites";
import type { EditionSummary } from "../../api/races";
import { REFRESH_MS } from "../../api/refresh";
import { Star } from "../../components/FavouriteButton";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { RiderLink, TeamLink } from "../../components/ProfileLinks";
import { StageState } from "../../components/StageState";
import { formatExit, formatPlace, formatStageOf } from "../../format";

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
    <ul className="card-rows">
      {riders.map(({ rider, team, standing }) => (
        <Favourite
          key={`rider-${rider.id}`}
          title={<RiderLink {...rider} />}
          detail={team?.name}
          {...describeStanding(standing, "General classification")}
        />
      ))}
      {teams.map(({ team, standing }) => (
        <Favourite
          key={`team-${team.id}`}
          title={<TeamLink {...team} />}
          {...describeStanding(standing, "Team classification")}
        />
      ))}
      {races.map((edition) => (
        <Favourite
          key={`race-${edition.race_id}`}
          title={<RaceLink edition={edition} />}
          text={edition.next_stage ? formatStageOf(edition, edition.next_stage) : "Finished"}
          value={edition.next_stage && <StageState state={edition.next_stage.state} />}
        />
      ))}
    </ul>
  );
}

interface FavouriteProps {
  title: ReactNode;
  detail?: string;
  text: ReactNode;
  /** What matters most: a place, or the state of a race. */
  value?: ReactNode;
}

function Favourite({ title, detail, text, value }: FavouriteProps) {
  return (
    <li className="flex items-center gap-3 border-b border-line p-4 last:border-0">
      <Star isSaved />
      <div className="grow">
        <h3>
          <span className="font-semibold">{title}</span>{" "}
          <span className="text-sm text-muted">{detail}</span>
        </h3>
        <p className="text-sm text-muted">{text}</p>
      </div>
      <p className="text-xl font-semibold whitespace-nowrap">{value}</p>
    </li>
  );
}

function RaceLink({ edition }: { edition: EditionSummary }) {
  return (
    <Link to={`/races/${edition.id}`} className="profile-link">
      {edition.name} {edition.year}
    </Link>
  );
}

function describeStanding(
  standing: FavouriteStanding | null,
  classification: string,
): Pick<FavouriteProps, "text" | "value"> {
  if (!standing) {
    return { text: "Not in any race yet" };
  }
  const { edition, place } = standing;
  return {
    text: (
      <>
        <RaceLink edition={edition} /> · {explainPlace(standing, classification)}
      </>
    ),
    value: place && formatPlace(place),
  };
}

function explainPlace(standing: FavouriteStanding, classification: string): string {
  const { edition, place, after_stage: afterStage, left_with_status: status } = standing;

  if (status) {
    return formatExit(edition.type, status, standing.left_on_stage);
  }
  if (afterStage === 0) {
    return "No official result yet";
  }
  if (edition.type === "one_day") {
    return "One-day race";
  }
  return place === null
    ? `No place in the ${classification.toLowerCase()}`
    : `${classification} after stage ${afterStage}`;
}
