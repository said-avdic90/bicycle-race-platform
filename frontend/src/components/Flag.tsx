import type { RiderDetails } from "../api/profiles";

export type Country = RiderDetails["country"];

interface FlagProps {
  country: Country;
  /** Empty where the name of the country stands next to the flag. */
  alt: string;
}

export function Flag({ country, alt }: FlagProps) {
  return (
    <img
      src={country.flag}
      alt={alt}
      title={country.name}
      // The line shows where a flag with white parts ends.
      className="aspect-3/2 w-6 shrink-0 rounded-xs object-cover ring-1 ring-current/20"
    />
  );
}
