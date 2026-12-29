import { Link } from "react-router";

import { useHome } from "../../api/home";
import { useSession } from "../../api/session";
import { EditionList } from "../../components/EditionList";
import { ErrorMessage, LoadingMessage } from "../../components/Messages";
import { FavouriteList } from "./FavouriteList";
import { TopTenCard } from "./TopTenCard";

export function HomePage() {
  const home = useHome();

  return (
    <>
      <h1 className="text-3xl font-semibold">Races</h1>
      <GuestInvitation />
      {home.isPending && <LoadingMessage>Loading races…</LoadingMessage>}
      {home.isLoadingError && (
        <div className="mt-6">
          <ErrorMessage error={home.error} />
        </div>
      )}
      {home.data && (
        <>
          {home.data.active.map(
            (edition) =>
              edition.next_stage &&
              edition.top_ten.length > 0 && (
                <TopTenCard
                  key={edition.id}
                  edition={edition}
                  stage={edition.next_stage}
                  updatedAt={home.dataUpdatedAt}
                />
              ),
          )}
          <FavouriteList />
          <EditionList
            title="Active"
            editions={home.data.active}
            emptyText="No race is running at the moment."
          />
          <EditionList
            title="Upcoming"
            editions={home.data.upcoming}
            emptyText="No races are planned yet."
          />
        </>
      )}
    </>
  );
}

function GuestInvitation() {
  const session = useSession();

  if (!session.data || session.data.account) {
    return null;
  }
  return (
    <p className="mt-2 text-slate-700">
      <Link to="/demo-users" className="font-medium underline underline-offset-4">
        Sign in
      </Link>{" "}
      to follow the full race.
    </p>
  );
}
