import { afterEach, describe, expect, it, vi } from "vitest";

import { formatDate, formatDateRange, formatStage } from "./format";

afterEach(() => vi.unstubAllEnvs());

describe("formatDate", () => {
  it.each(["America/Los_Angeles", "Europe/Sarajevo", "Pacific/Auckland"])(
    "shows the same day in %s",
    (timeZone) => {
      vi.stubEnv("TZ", timeZone);

      expect(formatDate("2026-06-12")).toBe("12 June 2026");
    },
  );
});

describe("formatDateRange", () => {
  it("shows a shared month and year once", () => {
    expect(plain(formatDateRange("2026-06-12", "2026-06-17"))).toBe("12-17 June 2026");
  });

  it("shows both years when a race crosses the new year", () => {
    expect(plain(formatDateRange("2026-12-30", "2027-01-04"))).toBe(
      "30 December 2026 - 4 January 2027",
    );
  });

  it("shows one date for a one-day race", () => {
    expect(formatDateRange("2026-06-12", "2026-06-12")).toBe("12 June 2026");
  });
});

describe("formatStage", () => {
  it("shows the type and distance", () => {
    const stage = {
      number: 3,
      date: "2026-06-14",
      type: "mountain",
      distance_km: 140.5,
      state: "scheduled",
    } as const;

    expect(formatStage(stage)).toBe("Mountain, 140.5 km");
  });
});

/** Ranges use special dashes and spaces, which differ between versions of the browser. */
function plain(text: string): string {
  return text.replace(/\s/g, " ").replace(/–/g, "-");
}
