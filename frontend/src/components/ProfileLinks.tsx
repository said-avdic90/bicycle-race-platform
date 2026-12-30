import type { ReactNode } from "react";
import { Link } from "react-router";

interface ProfileLinkProps {
  id: number;
  name: string;
}

export function RiderLink({ id, name }: ProfileLinkProps) {
  return (
    <Link to={`/riders/${id}`} className="profile-link">
      {name}
    </Link>
  );
}

export function TeamLink({ id, name }: ProfileLinkProps) {
  return (
    <Link to={`/teams/${id}`} className="profile-link">
      {name}
    </Link>
  );
}

/** Where every name is a link, lines under all of them would only be noise. */
export function QuietLink({ children }: { children: ReactNode }) {
  return <span className="[&_a]:no-underline [&_a]:hover:underline">{children}</span>;
}
