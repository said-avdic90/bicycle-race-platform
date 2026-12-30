/** A stage that nobody has drawn yet: only the outline of its profile. */
export function ComingSoonPicture() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 160 90"
      className="size-full fill-none stroke-control stroke-[1.5]"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray="4 4"
    >
      <path d="M0 74L22 62L36 68L64 32L80 54L92 46L104 58L128 22L146 50L160 44" />
      <path d="M128 22V8" />
      <path d="M128 8H142V15H128" />
    </svg>
  );
}
