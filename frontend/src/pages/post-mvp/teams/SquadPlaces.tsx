import { RIDER_TYPE_NAMES } from "../../../format";
import { PlaceBadge, PlaceKey } from "../PlaceBadge";
import { SeasonRiderLink } from "../SeasonLinks";
import type { RiderStatistics } from "../season/riderStatistics";
import { RACES } from "../season/season";

/** Every rider of a team in every race: who was there, and who did well where. */
export function SquadPlaces({ riders }: { riders: RiderStatistics[] }) {
  return (
    <section aria-labelledby="squad" className="mt-8">
      <h2 id="squad" className="text-xl font-semibold">
        The squad, race by race
      </h2>
      <p className="mt-0.5 mb-3 text-sm text-muted">
        The final place in every race. An empty field is a race without this rider.
      </p>
      <div className="card-rows overflow-x-auto">
        <table className="w-full">
          <caption className="sr-only">Final places of the squad</caption>
          <thead>
            <tr className="border-b border-line text-sm text-muted">
              <th scope="col" className="sticky left-0 z-1 bg-surface bg-clip-padding py-2 pl-4 text-left font-medium">
                Rider
              </th>
              {RACES.map(({ id, name, shortName }) => (
                <th key={id} scope="col" className="px-1 py-2 text-center font-medium">
                  <abbr title={name} className="no-underline">
                    {shortName}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {riders.map(({ rider, races }) => (
              <tr key={rider.id} className="border-b border-line last:border-0">
                <th
                  scope="row"
                  className="sticky left-0 z-1 bg-surface bg-clip-padding py-2 pr-2 pl-4 text-left font-normal"
                >
                  <SeasonRiderLink rider={rider} />
                  <span className="block text-sm text-muted">
                    {RIDER_TYPE_NAMES[rider.type]}, {rider.age}
                  </span>
                </th>
                {RACES.map((race) => {
                  const ridden = races.find((one) => one.race === race);
                  return (
                    <td key={race.id} className="px-1 py-2 text-center last:pr-4">
                      {ridden && <PlaceBadge place={ridden.placing?.place ?? null} />}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PlaceKey />
    </section>
  );
}
