import type { EntrySummary } from "../api/races";
import { FavouriteStar } from "./FavouriteButton";
import { RiderName } from "./ResultTable";

interface FavouriteRiderNameProps {
  entry: EntrySummary;
  /** For a table with many columns. The star is also on the page of the rider. */
  hidesStarOnPhone?: boolean;
}

/** A rider in a table, with the star that saves them as a favourite. */
export function FavouriteRiderName({ entry, hidesStarOnPhone }: FavouriteRiderNameProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <RiderName entry={entry} />
      </div>
      <div className={hidesStarOnPhone ? "hidden @md:block" : undefined}>
        <FavouriteStar riderId={entry.rider_id} name={entry.rider_name} />
      </div>
    </div>
  );
}
