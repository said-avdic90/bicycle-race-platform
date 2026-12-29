import { useEditions } from "../../api/races";
import { EditionList } from "../../components/EditionList";
import { ErrorMessage, LoadingMessage } from "../../components/Messages";

export function RacesPage() {
  const editions = useEditions();

  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold">All races</h1>
      {editions.isPending && <LoadingMessage>Loading races…</LoadingMessage>}
      {editions.isLoadingError && <ErrorMessage error={editions.error} />}
      {editions.data && (
        <>
          <EditionList
            title="Active"
            editions={editions.data.active}
            emptyText="No race is running at the moment."
          />
          <EditionList
            title="Upcoming"
            editions={editions.data.upcoming}
            emptyText="No races are planned yet."
          />
          <EditionList
            title="Finished"
            editions={editions.data.finished}
            emptyText="No race has finished yet."
          />
        </>
      )}
    </>
  );
}
