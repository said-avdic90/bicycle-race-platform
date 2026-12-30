import { type KeyboardEvent, type PointerEvent, useState } from "react";

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };

/** The middle of a column, in percent of the width of the chart. */
export function columnMiddle(column: number, count: number): number {
  return ((column + 0.5) / count) * 100;
}

/**
 * Which column of a chart is being read. The pointer only has to be in the column, not on a point,
 * and the arrow keys move between the columns.
 */
export function useColumn(count: number) {
  const [column, setColumn] = useState<number | null>(null);
  const move = (next: number) => setColumn(Math.min(Math.max(next, 0), count - 1));

  function followPointer(event: PointerEvent<HTMLElement>) {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    move(Math.floor(((event.clientX - left) / width) * count));
  }

  return {
    column,
    events: {
      tabIndex: 0,
      onPointerDown: followPointer,
      onPointerMove: followPointer,
      onPointerLeave: (event: PointerEvent) => {
        // A finger leaves right after the tap, but what it opened has to stay.
        if (event.pointerType !== "touch") {
          setColumn(null);
        }
      },
      onFocus: () => setColumn((current) => current ?? count - 1),
      onBlur: () => setColumn(null),
      onKeyDown: (event: KeyboardEvent) => {
        const step = STEPS[event.key];
        if (step) {
          event.preventDefault();
          move((column ?? count - 1) + step);
        }
      },
    },
  };
}
