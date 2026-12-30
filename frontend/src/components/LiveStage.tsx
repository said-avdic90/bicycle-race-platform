import { useState } from "react";

import type { LiveDetails, StageDetails } from "../api/races";
import { formatGap } from "../format";
import { EventEditor } from "./EventEditor";
import { EventList } from "./EventList";
import { FavouriteStar } from "./FavouriteButton";
import { OnTheRoad } from "./OnTheRoad";
import { ResultTable, RiderName } from "./ResultTable";
import { ShowAllButton } from "./ShowAllButton";

const ROWS_SHOWN_AT_ONCE = 10;

interface LiveStageProps {
  stage: StageDetails;
  live: LiveDetails;
  canEditEvents: boolean;
}

/** The race while it runs. A commissaire has the race on the left and the events on the right. */
export function LiveStage({ stage, live, canEditEvents }: LiveStageProps) {
  // A one-day race has no classifications.
  const general = stage.edition_type === "multi_stage" && (
    <VirtualGeneral rows={live.virtual_general} />
  );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <div className="grid gap-6">
        <OnTheRoad groups={live.groups} distanceKm={stage.distance_km} />
        {canEditEvents && general}
      </div>
      {canEditEvents ? (
        // On a phone the form comes first, because an event has to be recorded at once.
        <div className="max-lg:order-first">
          <EventEditor stage={stage} />
        </div>
      ) : (
        <div className="grid gap-6">
          <EventList events={stage.events} />
          {general}
        </div>
      )}
    </div>
  );
}

function VirtualGeneral({ rows }: { rows: LiveDetails["virtual_general"] }) {
  const [showsAll, setShowsAll] = useState(false);

  return (
    <section aria-label="Virtual general classification">
      <h2 className="text-xl font-semibold">Virtual general classification</h2>
      <p className="mb-3 text-sm text-muted">
        If the stage ended with these gaps, without time bonuses.
      </p>
      <ResultTable
        caption="Virtual general classification"
        valueTitles={["Gap"]}
        rows={showsAll ? rows : rows.slice(0, ROWS_SHOWN_AT_ONCE)}
      >
        {(row) => ({
          key: row.entry.id,
          position: row.position,
          name: (
            <div className="flex items-center justify-between gap-3">
              <div>
                <RiderName entry={row.entry} />
              </div>
              <FavouriteStar riderId={row.entry.rider_id} name={row.entry.rider_name} />
            </div>
          ),
          values: [formatGap(row.gap_seconds)],
        })}
      </ResultTable>
      <ShowAllButton
        showsAll={showsAll}
        rowsAtFirst={ROWS_SHOWN_AT_ONCE}
        riderCount={rows.length}
        onChange={setShowsAll}
      />
    </section>
  );
}
