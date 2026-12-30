const PATHS = {
  abandon: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M6.5 6.5l11 11",
  "arrow-left": "M19 12H5M11 6l-6 6 6 6",
  "arrow-right": "M5 12h14M13 6l6 6-6 6",
  attack: "M13 3 5 14h6l-1 7 8-11h-6z",
  check: "m5 12.5 4.5 4.5L19 7.5",
  crash: "M12 4 3 19.5h18zM12 10v4.5M12 17v.01",
  note: "M6 4h12v11l-5 5H6zM13 20v-5h5M9 8.5h6M9 12h3",
  pause: "M8 5v14M16 5v14",
  play: "m8 5 11 7-11 7z",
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
