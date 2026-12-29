import type { ReactNode } from "react";
import { Link } from "react-router";

import {
  type FavouriteStanding,
  type Favourites,
  useFavourites,
  useIsFan,
} from "../../api/favourites";
import type { EditionSummary } from "../../api/races";
import { REFRESH_MS } from "../../api/refresh";
import { NextStage } from "../../components/EditionCard";
import { Star } from "../../components/FavouriteButton";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { RiderLink, TeamLink } from "../../components/ProfileLinks";
import { RESULT_STATUS_NAMES } from "../../format";

/** What a fan has saved, with the latest official standing. */
export function FavouriteList() {
  return (
    useIsFan() && (
      <section aria-label="Your favourites" className="mt-8">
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
  if (favourites.isError) {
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
    <ul className="grid gap-4 sm:grid-cols-2">
      {riders.map((favourite) => (
        <RiderCard key={`rider-${favourite.rider.id}`} favourite={favourite} />
      ))}
      {teams.map(({ team, standing }) => (
        <Card key={`team-${team.id}`} title={<TeamLink {...team} />}>
          <Standing standing={standing} classification="team classification" />
        </Card>
      ))}
      {races.map((edition) => (
        <RaceCard key={`race-${edition.race_id}`} edition={edition} />
      ))}
    </ul>
  );
}

function Card({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <li className="rounded-lg border border-amber-300 bg-amber-50 p-4">
      <h3 className="text-lg font-semibold">
        <Star isSaved /> {title}
      </h3>
      {children}
    </li>
  );
}

function RiderCard({ favourite }: { favourite: Favourites["riders"][number] }) {
  const { rider, team, standing } = favourite;

  return (
    <Card title={<RiderLink {...rider} />}>
      {team && <p className="text-slate-600">{team.name}</p>}
      <Standing standing={standing} classification="general classification" />
    </Card>
  );
}

function RaceCard({ edition }: { edition: EditionSummary }) {
  return (
    <Card title={<RaceLink edition={edition} />}>
      {edition.next_stage ? (
        <NextStage edition={edition} stage={edition.next_stage} />
      ) : (
        <p className="text-slate-600">Finished</p>
      )}
    </Card>
  );
}

function RaceLink({ edition }: { edition: EditionSummary }) {
  return (
    <Link to={`/races/${edition.id}`} className="profile-link">
      {edition.name} {edition.year}
    </Link>
  );
}

interface StandingProps {
  standing: FavouriteStanding | null;
  classification: string;
}

function Standing({ standing, classification }: StandingProps) {
  if (!standing) {
    return <p className="mt-2">Not in any race yet</p>;
  }
  return (
    <p className="mt-2">
      <RaceLink edition={standing.edition} />
      <span className="block">{describeStanding(standing, classification)}</span>
    </p>
  );
}

function describeStanding(standing: FavouriteStanding, classification: string): string {
  const { edition, place, after_stage: afterStage, left_with_status: status } = standing;
  const isOneDay = edition.type === "one_day";

  if (status) {
    const reason = RESULT_STATUS_NAMES[status];
    return isOneDay ? reason : `${reason}, stage ${standing.left_on_stage}`;
  }
  if (afterStage === 0) {
    return "No official result yet";
  }
  if (isOneDay) {
    return place === null ? "Finished" : `Place ${place}`;
  }
  return place === null
    ? `No place in the ${classification}`
    : `Place ${place} in the ${classification} after stage ${afterStage}`;
}
