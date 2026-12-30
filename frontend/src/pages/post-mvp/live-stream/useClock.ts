import { useEffect, useState } from "react";

/** A tab in the background gets no frames. After it, the clock goes on from where it was. */
const LONGEST_FRAME_MS = 100;

/** The seconds for which the stream has been playing, for every frame of the screen. */
export function useClock() {
  // Whoever asked the device for less motion starts it on their own.
  const [isRunning, setIsRunning] = useState(
    () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!isRunning) {
      return;
    }
    let last: number | null = null;
    let frame = requestAnimationFrame(advance);

    function advance(now: number) {
      const passed = last === null ? 0 : Math.min(now - last, LONGEST_FRAME_MS);
      last = now;
      setSeconds((before) => before + passed / 1000);
      frame = requestAnimationFrame(advance);
    }

    return () => cancelAnimationFrame(frame);
  }, [isRunning]);

  return { seconds, isRunning, toggle: () => setIsRunning(!isRunning) };
}
