import { formatPlace } from "../../format";

const TONES = [
  { upTo: 1, name: "Win", color: "bg-accent text-on-accent" },
  { upTo: 3, name: "2nd or 3rd", color: "bg-primary text-on-primary" },
  { upTo: 10, name: "Top ten", color: "bg-primary-line text-ink" },
  { upTo: Infinity, name: "Below", color: "bg-quiet text-ink" },
];

/** A place, with a stronger color for a better one. Nothing stands for a rider who abandoned. */
export function PlaceBadge({ place }: { place: number | null }) {
  const color = place === null ? "text-muted" : TONES.find(({ upTo }) => place <= upTo)?.color;

  return (
    <span
      className={`inline-flex h-7 min-w-10 items-center justify-center rounded-md px-1.5 text-sm font-medium whitespace-nowrap ${color}`}
    >
      {place === null ? <abbr title="Did not finish">DNF</abbr> : formatPlace(place)}
    </span>
  );
}

export function PlaceKey() {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
      {TONES.map(({ name, color }) => (
        <li key={name} className="flex items-center gap-1.5">
          <span className={`size-3.5 rounded-sm ${color}`} />
          {name}
        </li>
      ))}
    </ul>
  );
}
