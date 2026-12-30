import {
  type FavouriteKind,
  isFavourite,
  useChangeFavourite,
  useFavourites,
  useIsFan,
} from "../api/favourites";
import { Icon } from "./Icon";

interface FavouriteButtonProps {
  kind: FavouriteKind;
  id: number;
}

/** On the page of a rider, a team or a race. Only fans have favourites. */
export function FavouriteButton(props: FavouriteButtonProps) {
  return useIsFan() && <FullButton {...props} />;
}

function FullButton({ kind, id }: FavouriteButtonProps) {
  const favourites = useFavourites();
  const change = useChangeFavourite(kind, id);

  if (!favourites.data) {
    return null;
  }
  const isSaved = isFavourite(favourites.data, kind, id);
  return (
    <div>
      <button
        type="button"
        className="button-secondary"
        disabled={change.isPending}
        onClick={() => change.mutate(!isSaved)}
      >
        <Star isSaved={isSaved} />
        {isSaved ? `Remove ${kind} from favourites` : `Add ${kind} to favourites`}
      </button>
      <SaveProblem error={change.error} />
    </div>
  );
}

interface FavouriteStarProps {
  riderId: number;
  name: string;
}

/** Only the star, for a rider in a list. */
export function FavouriteStar(props: FavouriteStarProps) {
  return useIsFan() && <StarButton {...props} />;
}

function StarButton({ riderId, name }: FavouriteStarProps) {
  const favourites = useFavourites();
  const change = useChangeFavourite("rider", riderId);

  if (!favourites.data) {
    return null;
  }
  const isSaved = isFavourite(favourites.data, "rider", riderId);
  return (
    <div className="text-right">
      <button
        type="button"
        className="cursor-pointer rounded-lg px-2 py-0.5 align-middle hover:bg-primary-soft disabled:cursor-wait disabled:opacity-60"
        aria-label={`${name}, favourite`}
        aria-pressed={isSaved}
        disabled={change.isPending}
        onClick={() => change.mutate(!isSaved)}
      >
        <Star isSaved={isSaved} />
      </button>
      <SaveProblem error={change.error} />
    </div>
  );
}

function SaveProblem({ error }: { error: Error | null }) {
  return (
    error && (
      <p role="alert" className="mt-1 text-sm text-danger">
        {error.message}
      </p>
    )
  );
}

export function Star({ isSaved }: { isSaved: boolean }) {
  return (
    <span className={isSaved ? "text-primary" : "text-control"}>
      <Icon name="star" isFilled={isSaved} />
    </span>
  );
}
