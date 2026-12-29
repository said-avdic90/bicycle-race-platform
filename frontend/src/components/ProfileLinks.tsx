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
