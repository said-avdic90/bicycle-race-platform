import type { RaceProgress } from "../api/races";
import { REFRESH_SECONDS } from "../api/refresh";

/** The race moves on between two answers. Without a new answer it stops, not to run away. */
export function kilometreNow(
  progress: RaceProgress,
  distanceKm: number,
  secondsSinceAnswer: number,
): number {
  const movingSeconds = Math.min(secondsSinceAnswer, REFRESH_SECONDS);
  return Math.min(
    progress.kilometre + movingSeconds * progress.kilometres_per_second,
    distanceKm,
  );
}
