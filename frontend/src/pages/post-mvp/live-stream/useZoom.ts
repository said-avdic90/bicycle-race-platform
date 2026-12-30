import { useEffect, useState } from "react";

const ZOOM_MS = 700;

/** 0 for the whole map and 1 for the close-up, with everything in between on the way there. */
export function useZoom(isCloseUp: boolean): number {
  const target = isCloseUp ? 1 : 0;
  const [zoom, setZoom] = useState(target);

  useEffect(() => {
    const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last: number | null = null;
    let left = isStill ? 0 : ZOOM_MS;
    let frame = requestAnimationFrame(advance);

    function advance(now: number) {
      const passed = last === null ? 0 : now - last;
      last = now;
      left -= passed;
      if (left <= 0) {
        setZoom(target);
        return;
      }
      const step = passed / ZOOM_MS;
      setZoom((before) =>
        before < target ? Math.min(target, before + step) : Math.max(target, before - step),
      );
      frame = requestAnimationFrame(advance);
    }

    return () => cancelAnimationFrame(frame);
  }, [target]);

  // Slower at the beginning and at the end.
  return zoom * zoom * (3 - 2 * zoom);
}
