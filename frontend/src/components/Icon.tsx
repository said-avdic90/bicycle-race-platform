const PATHS = {
  reset: "M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5",
  "sign-out": "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  star: "m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z",
};

interface IconProps {
  name: keyof typeof PATHS;
  isFilled?: boolean;
}

/** Only a decoration. The words next to it, or the label of the button, say the same. */
export function Icon({ name, isFilled = false }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`size-5 shrink-0 stroke-current stroke-2 ${isFilled ? "fill-current" : "fill-none"}`}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
