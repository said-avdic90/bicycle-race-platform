import type { ReactNode } from "react";

import { countPoints, formatPlace } from "../../../format";
import { FinishRoad } from "./FinishRoad";
import { finishOf, pointsAt, type Prediction, type Rider, ROUND } from "./game";
import { EmptyJersey, Jersey } from "../Jersey";

/** The places in every row of the road: the winner is the closest to the finish. */
const ROWS = [
  { places: [0], gap: "" },
  { places: [1, 2], gap: "gap-6 sm:gap-20" },
  { places: [3, 4], gap: "gap-10 sm:gap-44" },
];

interface PredictionBoardProps {
  prediction: Prediction;
  chosenPlace: number | null;
  onChoosePlace: (place: number) => void;
  isFinished: boolean;
  /** What can be done now, below the road. */
  children: ReactNode;
}

/** The predicted riders on the road to the finish. */
export function PredictionBoard(props: PredictionBoardProps) {
  const { prediction, chosenPlace, onChoosePlace, isFinished, children } = props;

  return (
    <section aria-labelledby="prediction" className="card flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 p-4">
        <div>
          <h2 id="prediction" className="text-xl font-semibold">
            Your top five
          </h2>
          <p className="text-sm text-muted">
            Round {ROUND.number} · {ROUND.race} · {ROUND.course}
          </p>
        </div>
        <span
          className={`badge ${isFinished ? "bg-success-soft text-success" : "bg-warning-soft text-warning"}`}
        >
          {isFinished ? "Finished" : "Open until the start"}
        </span>
      </div>
      <div className="relative grow px-2 pt-28 pb-6 sm:pt-30">
        <FinishRoad />
        <div className="relative grid gap-3 sm:gap-5">
          {ROWS.map(({ places, gap }) => (
            <div key={gap} className={`flex justify-center ${gap}`}>
              {places.map((place) => (
                <PlaceOnRoad
                  key={place}
                  place={place}
                  rider={prediction.places[place] ?? null}
                  isDouble={prediction.places[place]?.bib === prediction.doubleBib}
                  isChosen={place === chosenPlace}
                  points={isFinished ? pointsAt(prediction, place) : null}
                  onChoose={() => onChoosePlace(place)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

interface PlaceOnRoadProps {
  place: number;
  rider: Rider | null;
  isDouble: boolean;
  isChosen: boolean;
  /** Empty until the race is over. */
  points: number | null;
  onChoose: () => void;
}

function PlaceOnRoad({ place, rider, isDouble, isChosen, points, onChoose }: PlaceOnRoadProps) {
  return (
    <button
      type="button"
      aria-pressed={isChosen}
      disabled={points !== null}
      onClick={onChoose}
      className="group grid min-w-0 max-w-32 flex-1 cursor-pointer justify-items-center rounded-lg focus-visible:outline-accent disabled:cursor-default sm:max-w-38"
    >
      <span className="relative">
        {rider ? (
          <Jersey team={rider.team} bib={rider.bib} size="size-16 sm:size-18" />
        ) : (
          <EmptyJersey size="size-16 sm:size-18" />
        )}
        {rider && isDouble && (
          <span className="absolute top-0 -right-5 rounded-full bg-accent px-1.5 text-sm font-semibold text-on-accent">
            <span className="sr-only">Counts double </span>×2
          </span>
        )}
      </span>
      <span
        className={`w-full rounded-lg bg-header px-1.5 py-1 leading-tight text-white transition group-enabled:group-hover:bg-header-soft ${
          isChosen ? "ring-3 ring-accent" : ""
        }`}
      >
        <span className="block text-sm font-semibold">{rider ? rider.name : "Add a rider"}</span>{" "}
        <span className="block text-xs text-white/80">
          {formatPlace(place + 1)}
          {rider && points !== null && ` · ${describeFinish(rider)}`}
        </span>{" "}
        {points !== null && (
          <span
            className={`mt-1 block rounded text-sm font-semibold ${points > 0 ? "bg-accent text-on-accent" : "bg-white/15"}`}
          >
            {countPoints(points)}
          </span>
        )}
      </span>
    </button>
  );
}

function describeFinish(rider: Rider): string {
  const finish = finishOf(rider);
  return finish ? `was ${formatPlace(finish)}` : "not in top 5";
}
