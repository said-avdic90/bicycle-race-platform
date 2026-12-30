const PATHS = {
  abandon: "M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M6.5 6.5l11 11",
  "arrow-left": "M19 12H5M11 6l-6 6 6 6",
  "arrow-right": "M5 12h14M13 6l6 6-6 6",
  "arrow-up": "M12 19V5M6 11l6-6 6 6",
  attack: "M13 3 5 14h6l-1 7 8-11h-6z",
  check: "m5 12.5 4.5 4.5L19 7.5",
  cookie:
    "M12 3.5a8.5 8.5 0 1 0 8.5 8.5 4 4 0 0 1-4.3-4.2A4 4 0 0 1 12 3.5M8.5 10.5v.01M9.5 15.5v.01M14.5 14.5v.01",
  crash: "M12 4 3 19.5h18zM12 10v4.5M12 17v.01",
  climb: "m2.5 19 6.5-12 4 7 2.5-4 6 9z",
  close: "M6 6l12 12M18 6 6 18",
  "full-screen": "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  globe:
    "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M3.5 12h17M12 3.5c2.6 2.6 3.6 5.4 3.6 8.5s-1 5.9-3.6 8.5c-2.6-2.6-3.6-5.4-3.6-8.5s1-5.9 3.6-8.5",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  moon: "M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z",
  note: "M6 4h12v11l-5 5H6zM13 20v-5h5M9 8.5h6M9 12h3",
  pause: "M8 5v14M16 5v14",
  pencil: "M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19zM13.5 7l3.5 3.5",
  person: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4.5 20a7.5 7.5 0 0 1 15 0",
  play: "m8 5 11 7-11 7z",
  plus: "M12 5v14M5 12h14",
  reset: "M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5",
  "sign-out": "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  sprint: "M6 21V4h12l-3 4.5 3 4.5H6",
  star: "m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4",
  trash: "M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13",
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
