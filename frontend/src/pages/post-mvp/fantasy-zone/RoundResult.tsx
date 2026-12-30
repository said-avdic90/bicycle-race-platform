import { Place } from "../../../components/Place";
import { formatPlace } from "../../../format";
import { pointsAt, type Prediction, RESULT, totalPoints } from "./game";
import { Jersey } from "../Jersey";

/** The first five of the race, and what the prediction earned for each of them. */
export function RoundResult({ prediction }: { prediction: Prediction }) {
  return (
    <section aria-labelledby="result" className="card flex flex-col overflow-hidden">
      <div className="p-4">
        <h2 id="result" className="text-xl font-semibold">
          How it ended
        </h2>
        <p className="text-sm text-muted">Riders outside the top five earn nothing.</p>
      </div>
      <ol className="grid grow divide-y divide-line border-t border-line">
        {RESULT.map((rider, index) => {
          const predicted = prediction.places.findIndex((other) => other?.bib === rider.bib);
          return (
            <li key={rider.bib} className="flex items-center gap-3 px-4 py-3">
              <Place position={index + 1} />
              <Jersey team={rider.team} bib={rider.bib} size="size-10" />
              <div className="min-w-0 grow leading-tight">
                <p className="font-medium">{rider.name}</p>
                <p className="text-sm text-muted">
                  {predicted === -1
                    ? "Not in your top five"
                    : `You said ${formatPlace(predicted + 1)}`}
                  {predicted !== -1 && rider.bib === prediction.doubleBib && ", counts double"}
                </p>
              </div>
              <span className="text-lg font-semibold tabular-nums">
                {predicted === -1 ? "–" : `+${pointsAt(prediction, predicted)}`}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="flex items-baseline justify-between border-t border-accent bg-accent-soft p-4 font-semibold">
        Your points in this round
        <span className="text-3xl tabular-nums">+{totalPoints(prediction)}</span>
      </p>
    </section>
  );
}
