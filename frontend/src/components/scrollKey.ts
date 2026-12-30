import type { Location } from "react-router";

/**
 * Under which name the place of the scrollbar is kept. The router calls every page that was opened
 * by its address "default", so such a page would start where the one before it was left.
 */
export function scrollKey({ key, pathname }: Pick<Location, "key" | "pathname">): string {
  return key === "default" ? pathname : key;
}
