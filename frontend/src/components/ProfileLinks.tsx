import { Link } from "react-router";

import type { EditionSummary } from "../api/races";

interface ProfileLinkProps {
  id: number;
  name: string;
}

export function RiderLink({ id, name }: ProfileLinkProps) {
  return (
    <Link to={`/riders/${id}`} className="name-link">
      {name}
    </Link>
  );
}

export function TeamLink({ id, name }: ProfileLinkProps) {
  return (
    <Link to={`/teams/${id}`} className="name-link">
      {name}
    </Link>
  );
}

export function RaceLink({ edition }: { edition: EditionSummary }) {
  return (
    <Link to={`/races/${edition.id}`} className="name-link">
      {edition.name} {edition.year}
    </Link>
  );
}
