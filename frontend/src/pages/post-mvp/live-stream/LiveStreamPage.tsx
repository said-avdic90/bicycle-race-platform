import { useState } from "react";

import { BackLink } from "../../../components/BackLink";
import { LiveStatistics } from "./LiveStatistics";
import { groupsAt, SPEED_UP } from "./race";
import { RiderDetails } from "./RiderDetails";
import { RouteMap } from "./RouteMap";
import { useClock } from "./useClock";
import { useZoom } from "./useZoom";
import { VideoPlayer } from "./VideoPlayer";

/** From the breakaway, so that they are easy to see on the map. */
const FIRST_CHOSEN_BIB = 14;

/** A sketch: the TV picture, live statistics and every rider on the map. */
export function LiveStreamPage() {
  const { seconds, isRunning, toggle } = useClock();
  const [chosenBib, setChosenBib] = useState(FIRST_CHOSEN_BIB);
  const [isCloseUp, setIsCloseUp] = useState(false);
  const zoom = useZoom(isCloseUp);

  const groups = groupsAt(seconds);
  // Numbers that change with every frame could not be read.
  const shownGroups = groupsAt(Math.floor(seconds));
  const leaders = shownGroups.find(({ kind }) => kind === "breakaway");
  const peloton = shownGroups.find(({ kind }) => kind === "peloton");

  return (
    <>
      <BackLink to="/post-mvp">Post-MVP</BackLink>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Live stream</h1>
      <p className="mt-1 mb-6 text-muted">
        A sketch with a made-up race. A drawing stands in for the TV picture, and the race runs{" "}
        {SPEED_UP} times faster than a real one.
      </p>
      {leaders && peloton && (
        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <VideoPlayer
            seconds={seconds}
            isPlaying={isRunning}
            onToggle={toggle}
            leaders={leaders}
            peloton={peloton}
          />
          <LiveStatistics groups={shownGroups} leaders={leaders} peloton={peloton} />
        </div>
      )}
      <section aria-labelledby="map" className="mt-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="map" className="text-xl font-semibold">
              Riders on the map
            </h2>
            <p className="text-sm text-muted">
              A GPS tag on every bike sends its position. The map stops together with the picture.
            </p>
          </div>
          <div role="group" aria-label="Map view" className="flex gap-2">
            <button
              type="button"
              className="button-choice"
              aria-pressed={!isCloseUp}
              onClick={() => setIsCloseUp(false)}
            >
              Whole course
            </button>
            <button
              type="button"
              className="button-choice"
              aria-pressed={isCloseUp}
              onClick={() => setIsCloseUp(true)}
            >
              Close-up
            </button>
          </div>
        </div>
        <div className="grid items-start gap-4 md:grid-cols-[2fr_1fr]">
          <RouteMap groups={groups} chosenBib={chosenBib} onChoose={setChosenBib} zoom={zoom} />
          <RiderDetails groups={shownGroups} chosenBib={chosenBib} onChoose={setChosenBib} />
        </div>
      </section>
    </>
  );
}
