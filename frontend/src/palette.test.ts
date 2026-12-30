import { expect, it } from "vitest";

import styles from "./index.css?raw";

type Rgb = [number, number, number];

/** WCAG 2.2: normal text, and a symbol or the border of a button or a field. */
const TEXT = 4.5;
const SHAPE = 3;

/** Every text, symbol or border next to the backgrounds on which it stands. */
const PAIRS: [front: string, backs: string[], minimum: number][] = [
  ["ink", ["page", "surface", "quiet", "primary-soft", "primary-line", "accent-soft"], TEXT],
  ["muted", ["page", "surface", "quiet", "primary-soft", "accent-soft"], TEXT],
  ["primary", ["page", "surface", "primary-soft"], TEXT],
  ["primary-hover", ["primary-soft", "primary-line"], TEXT],
  ["on-primary", ["primary", "primary-hover"], TEXT],
  ["on-accent", ["accent", "accent-hover"], TEXT],
  ["white", ["header", "header-soft"], TEXT],
  ["header", ["white"], TEXT],
  ["danger", ["page", "surface", "danger-soft", "primary-soft"], TEXT],
  ["warning", ["warning-soft"], TEXT],
  ["success", ["surface", "success-soft"], TEXT],
  ["control", ["page", "surface"], SHAPE],
  ["white", ["jersey-points", "jersey-mountains"], SHAPE],
  ["chart-flat", ["surface"], SHAPE],
  ["chart-hilly", ["surface"], SHAPE],
  ["chart-mountain", ["surface"], SHAPE],
];

function findColor(name: string, theme: "light" | "dark"): Rgb {
  const value = styles.match(new RegExp(`--color-${name}: (.+);`))?.[1] ?? "";
  const colors = value.match(/#[0-9a-f]{6}/g) ?? [];
  const color = (theme === "dark" ? colors[1] : undefined) ?? colors[0] ?? "";
  const channel = (start: number) => parseInt(color.slice(start, start + 2), 16);
  return [channel(1), channel(3), channel(5)];
}

function luminance(color: Rgb): number {
  const [red, green, blue] = color.map((channel) => {
    const part = channel / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(one: Rgb, other: Rgb): number {
  const [dark = 0, light = 0] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

it("knows the contrast of black and white", () => {
  expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21);
});

it.each(["light", "dark"] as const)("has enough contrast in the %s theme", (theme) => {
  const tooWeak = PAIRS.flatMap(([front, backs, minimum]) =>
    backs
      .map((back) => ({ back, ratio: contrast(findColor(front, theme), findColor(back, theme)) }))
      .filter(({ ratio }) => !(ratio >= minimum))
      .map(({ back, ratio }) => `${front} on ${back}: ${ratio.toFixed(2)}`),
  );

  expect(tooWeak).toEqual([]);
});

it("has enough contrast for the lighter text in the header", () => {
  for (const theme of ["light", "dark"] as const) {
    const header = findColor("header", theme);
    const text = header.map((channel) => channel * 0.25 + 255 * 0.75) as Rgb;
    expect(contrast(text, header)).toBeGreaterThan(TEXT);
  }
});
