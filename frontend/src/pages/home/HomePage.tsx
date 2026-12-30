import { useHome } from "../../api/home";
import { EmptyMessage, ErrorMessage, LoadingMessage } from "../../components/Messages";
import { ActiveRace } from "./ActiveRace";
import { FavouriteList } from "./FavouriteList";
import { UpcomingRaces } from "./UpcomingRaces";

export function HomePage() {
  const home = useHome();

  return (
    <>
      <h1 className="sr-only">Races</h1>
      {home.isPending && <LoadingMessage>Loading races…</LoadingMessage>}
      {home.isLoadingError && <ErrorMessage error={home.error} />}
      {home.data && (
        <>
          {home.data.active.length === 0 && (
            <div className="mb-8">
              <EmptyMessage>No race is running at the moment.</EmptyMessage>
            </div>
          )}
          {home.data.active.map(
            (edition) =>
              edition.next_stage && (
                <ActiveRace
                  key={edition.id}
                  edition={edition}
                  stage={edition.next_stage}
                  updatedAt={home.dataUpdatedAt}
                />
              ),
          )}
          <div className="grid gap-8">
            <FavouriteList />
            <UpcomingRaces editions={home.data.upcoming} />
          </div>
        </>
      )}
    </>
  );
}
