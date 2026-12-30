import { useState } from "react";

import { BackLink } from "../../../components/BackLink";
import { formatPlace } from "../../../format";
import {
  addRider,
  DOUBLE,
  FIRST_PREDICTION,
  POINTS,
  removeRider,
  type Rider,
  ROUND,
  swapPlaces,
  totalPoints,
} from "./game";
import { ALL_FANS, YOUR_POINTS, yourRow } from "./standings";
import { Leagues } from "./Leagues";
import { formatCount, formatOrdinal } from "../numbers";
import { PredictionBoard } from "./PredictionBoard";
import { RiderMarket } from "./RiderMarket";
import { RoundResult } from "./RoundResult";

const RULES = [
  { points: POINTS.exact, text: "for the exact place" },
  { points: POINTS.oneOff, text: "for one place off" },
  { points: POINTS.inTopFive, text: "for anyone else in the top five" },
];

/** A sketch: fans predict the first five of a race, earn points and compare them in leagues. */
export function FantasyZonePage() {
  const [prediction, setPrediction] = useState(FIRST_PREDICTION);
  const [chosenPlace, setChosenPlace] = useState<number | null>(null);
  const [isFinished, setIsFinished] = useState(false);

  const riders = prediction.places.filter((rider) => rider !== null);
  const missing = prediction.places.length - riders.length;
  const chosenRider = chosenPlace === null ? null : prediction.places[chosenPlace];
  const roundPoints = isFinished ? totalPoints(prediction) : null;

  function choosePlace(place: number) {
    if (chosenPlace === null || (!chosenRider && !prediction.places[place])) {
      setChosenPlace(place);
    } else {
      setPrediction(swapPlaces(prediction, chosenPlace, place));
      setChosenPlace(null);
    }
  }

  function add(rider: Rider) {
    setPrediction(addRider(prediction, rider, chosenPlace));
    setChosenPlace(null);
  }

  function remove(bib: number) {
    setPrediction(removeRider(prediction, bib));
    setChosenPlace(null);
  }

  function toggleFinish() {
    setIsFinished(!isFinished);
    setChosenPlace(null);
  }

  return (
    <>
      <BackLink to="/post-mvp">Post-MVP</BackLink>
      <Header roundPoints={roundPoints} />
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <PredictionBoard
          prediction={prediction}
          chosenPlace={chosenPlace}
          onChoosePlace={choosePlace}
          isFinished={isFinished}
        >
          <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
            {chosenPlace !== null && chosenRider ? (
              <>
                <p>
                  <span className="font-semibold">{chosenRider.name}</span>
                  <span className="block text-sm text-muted">
                    Choose another place to swap with {formatPlace(chosenPlace + 1)}.
                  </span>
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="button-choice"
                    aria-pressed={prediction.doubleBib === chosenRider.bib}
                    onClick={() => setPrediction({ ...prediction, doubleBib: chosenRider.bib })}
                  >
                    Count double
                  </button>
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => remove(chosenRider.bib)}
                  >
                    Remove
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="min-w-48 flex-1 text-sm text-muted" role="status">
                  {describeNextStep(missing, isFinished)}
                </p>
                {missing === 0 && (
                  <button
                    type="button"
                    className={isFinished ? "button-secondary" : "button-primary"}
                    onClick={toggleFinish}
                  >
                    {isFinished ? "Change the prediction" : "See how it ends"}
                  </button>
                )}
              </>
            )}
          </div>
        </PredictionBoard>
        {isFinished ? (
          <RoundResult prediction={prediction} />
        ) : (
          <RiderMarket
            chosenBibs={riders.map(({ bib }) => bib)}
            placeCount={prediction.places.length}
            hasRoom={missing > 0 || chosenPlace !== null}
            onAdd={add}
            onRemove={remove}
          />
        )}
      </div>
      <Rules />
      <Leagues roundPoints={roundPoints} />
    </>
  );
}

function describeNextStep(missing: number, isFinished: boolean): string {
  if (isFinished) {
    return "The points are already in your leagues below.";
  }
  if (missing > 0) {
    return `Add ${missing} more ${missing === 1 ? "rider" : "riders"}. Choose one on the road to move, double or remove them.`;
  }
  return "Your top five is complete. It would lock when the race starts, but here you can see the finish now.";
}

function Header({ roundPoints }: { roundPoints: number | null }) {
  const place = yourRow(ALL_FANS, roundPoints)?.place ?? 1;

  return (
    <div className="mt-2 mb-4 grid gap-5 rounded-2xl bg-header p-5 text-white sm:p-6 lg:grid-cols-[1fr_auto] lg:items-center">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Fantasy Zone</h1>
        <p className="mt-2 max-w-prose">
          Predict who finishes where, earn points and beat your friends.
        </p>
        <p className="mt-1 text-sm text-white/75">
          A sketch with made-up fans and points. Nothing is saved.
        </p>
      </div>
      <dl className="grid grid-cols-[2fr_3fr_2fr] gap-2 sm:grid-cols-3 sm:gap-3">
        <Fact title="Your points" value={String(YOUR_POINTS + (roundPoints ?? 0))} />
        <Fact title={`Of ${formatCount(ALL_FANS.memberCount)} fans`} value={formatOrdinal(place)} />
        <Fact title={`Round of ${ROUND.count}`} value={String(ROUND.number)} />
      </dl>
    </div>
  );
}

function Fact({ title, value }: { title: string; value: string }) {
  return (
    <div className="flex flex-col-reverse justify-end rounded-xl bg-header-soft px-3 py-2 sm:min-w-28 sm:px-4 sm:py-3">
      <dt className="text-xs text-white/80 sm:text-sm">{title}</dt>
      <dd className="text-xl font-semibold tabular-nums sm:text-2xl">{value}</dd>
    </div>
  );
}

function Rules() {
  return (
    <section aria-labelledby="rules" className="mt-8">
      <h2 id="rules" className="mb-3 text-xl font-semibold">
        How points work
      </h2>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {RULES.map(({ points, text }) => (
          <li key={text} className="card p-4">
            <span className="block text-2xl font-semibold tabular-nums">+{points}</span>
            <span className="text-sm text-muted">{text}</span>
          </li>
        ))}
        <li className="rounded-xl border border-accent bg-accent-soft p-4">
          <span className="block text-2xl font-semibold tabular-nums">×{DOUBLE}</span>
          <span className="text-sm">for the one rider you count double</span>
        </li>
      </ul>
    </section>
  );
}
