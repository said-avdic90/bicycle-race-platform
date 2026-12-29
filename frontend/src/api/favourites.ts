import { useQuery } from "@tanstack/react-query";

import { useChange } from "./change";
import { get, send } from "./client";
import type { components } from "./schema";
import { useSession } from "./session";

type Schemas = components["schemas"];
export type Favourites = Schemas["Favourites"];
export type FavouriteStanding = Schemas["FavouriteStanding"];
export type FavouriteKind = Schemas["FavouriteKind"];

/** The server refuses everyone else, so only fans may ask for favourites. */
export function useIsFan(): boolean {
  return useSession().data?.account?.role === "fan";
}

export function useFavourites(refetchInterval: number | false = false) {
  return useQuery({
    queryKey: ["favourites"],
    queryFn: () => get<Favourites>("/me/favourites"),
    refetchInterval,
  });
}

export function useChangeFavourite(kind: FavouriteKind, id: number) {
  return useChange((isSaved: boolean) =>
    send(isSaved ? "PUT" : "DELETE", `/me/favourites/${kind}/${id}`),
  );
}

export function isFavourite(favourites: Favourites, kind: FavouriteKind, id: number): boolean {
  switch (kind) {
    case "rider":
      return favourites.riders.some((favourite) => favourite.rider.id === id);
    case "team":
      return favourites.teams.some((favourite) => favourite.team.id === id);
    case "race":
      return favourites.races.some((edition) => edition.race_id === id);
  }
}
