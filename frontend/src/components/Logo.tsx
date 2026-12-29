/**
 * A bicycle whose frame is the profile of a mountain stage. The front wheel is the leader.
 * public/favicon.svg is the same drawing.
 */
export function Logo() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 8 48 36"
      className="h-8 w-auto fill-none stroke-current stroke-4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="36.5" cy="32" r="8.5" className="stroke-accent" />
      <circle cx="11.5" cy="32" r="8.5" />
      <path d="M11.5 32 21.5 12l6 10 3-4 6 14" />
    </svg>
  );
}
