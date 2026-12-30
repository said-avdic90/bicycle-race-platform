import { formatInitials } from "../format";

interface AvatarProps {
  name: string;
  /** The size, the shape and the colors. */
  className: string;
}

/** The initials of a person or a team, always next to the full name. */
export function Avatar({ name, className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center font-semibold ${className}`}
    >
      {formatInitials(name)}
    </span>
  );
}
