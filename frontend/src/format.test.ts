import { afterEach, describe, expect, it, vi } from "vitest";

import {
  dayAfter,
  formatDate,
  formatDateRange,
  formatDateTime,
  formatDay,
  formatExit,
  formatGap,
  formatInitials,
  formatPlace,
  formatProgress,
  formatShortDate,
  formatShortMonth,
  formatStage,
  formatTime,
  parseTime,
  TIME_PATTERN,
} from "./format";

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

it.each(["America/Los_Angeles", "Pacific/Auckland"])(
  "takes the day and the month from the date itself in %s",
  (timeZone) => {
    vi.stubEnv("TZ", timeZone);

    expect(formatDay("2027-01-01")).toBe("1");
    expect(formatShortMonth("2027-01-01")).toBe("Jan");
    expect(formatShortDate("2027-01-01")).toBe("1 Jan");
  },
);

describe("dayAfter", () => {
  it.each([
    ["2026-06-12", "2026-06-13"],
    ["2026-12-31", "2027-01-01"],
    ["2028-02-28", "2028-02-29"],
  ])("follows %s with %s", (date, next) => {
    // A time zone in which the clocks change at midnight.
    vi.stubEnv("TZ", "America/Santiago");

    expect(dayAfter(date)).toBe(next);
  });
});

describe("formatDateTime", () => {
  it.each([
    ["Europe/Sarajevo", "12 June 2026 at 20:00"],
    ["Pacific/Auckland", "13 June 2026 at 06:00"],
  ])("shows the time in %s", (timeZone, expected) => {
    vi.stubEnv("TZ", timeZone);

    expect(formatDateTime("2026-06-12T18:00:00Z")).toBe(expected);
  });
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
      id: 1,
      number: 3,
      date: "2026-06-14",
      type: "mountain",
      distance_km: 140.5,
      state: "scheduled",
    } as const;

    expect(formatStage(stage)).toBe("Mountain, 140.5 km");
  });
});

describe("formatExit", () => {
  it("names the stage, except in a one-day race", () => {
    expect(formatExit("multi_stage", "DNF", 3)).toBe("Did not finish, stage 3");
    expect(formatExit("one_day", "DNF", 1)).toBe("Did not finish");
  });
});

describe("formatTime", () => {
  it.each([
    [14405, "4:00:05"],
    [59, "0:00:59"],
    [58365, "16:12:45"],
  ])("shows %i seconds as %s", (seconds, expected) => {
    expect(formatTime(seconds)).toBe(expected);
  });
});

describe("formatProgress", () => {
  it.each([
    [0, "0.0", "138.5"],
    [1.39, "1.3", "137.2"],
    [138.49, "138.4", "0.1"],
    [138.5, "138.5", "0.0"],
  ])("after %f of 138.5 km shows %s ridden and %s left", (kilometre, ridden, left) => {
    expect(formatProgress(kilometre, 138.5)).toEqual({ ridden, left });
  });
});

describe("formatPlace", () => {
  it.each([
    [1, "1st"],
    [2, "2nd"],
    [3, "3rd"],
    [4, "4th"],
    [11, "11th"],
    [12, "12th"],
    [13, "13th"],
    [21, "21st"],
    [62, "62nd"],
  ])("writes %i as %s", (place, expected) => {
    expect(formatPlace(place)).toBe(expected);
  });
});

describe("formatInitials", () => {
  it.each([
    ["Sam Ellery", "SE"],
    ["Anna van Holt", "AH"],
    ["Ingrid", "I"],
  ])("shortens %s to %s", (name, expected) => {
    expect(formatInitials(name)).toBe(expected);
  });
});

describe("formatGap", () => {
  it.each([
    [0, "0:00"],
    [7, "+0:07"],
    [60, "+1:00"],
    [3599, "+59:59"],
    [3723, "+1:02:03"],
  ])("shows %i seconds as %s", (seconds, expected) => {
    expect(formatGap(seconds)).toBe(expected);
  });
});

/** Ranges use special dashes and spaces, which differ between versions of the browser. */
function plain(text: string): string {
  return text.replace(/\s/g, " ").replace(/–/g, "-");
}

describe("parseTime", () => {
  it.each([
    ["4:00:05", 14_405],
    ["04:03:11", 14_591],
    ["0:00:01", 1],
  ])("reads %s", (time, seconds) => {
    expect(parseTime(time)).toBe(seconds);
  });

  it("reads what formatTime writes", () => {
    expect(parseTime(formatTime(14_591))).toBe(14_591);
  });
});

describe("TIME_PATTERN", () => {
  const isAccepted = (time: string) => new RegExp(`^(?:${TIME_PATTERN})$`, "v").test(time);

  it.each(["4:03:11", "04:03:11", "12:00:00", "0:00:01", "23:59:59"])("accepts %s", (time) => {
    expect(isAccepted(time)).toBe(true);
  });

  const refused = ["4:03", "4:60:00", "4:3:11", "+0:45", "", "0:00:00", "24:00:00", "25:00:00"];

  it.each(refused)("refuses '%s'", (time) => {
    expect(isAccepted(time)).toBe(false);
  });
});
