import { describe, expect, it } from "vitest";
import {
  addDays,
  addMonths,
  clockTimeSchema,
  daysBetween,
  formatClockTime,
  formatLocalDate,
  localDateSchema,
  momentInManila,
  monthSchema,
  todayInManila,
} from "./dates";

describe("addMonths", () => {
  it.each([
    ["2026-01-31", 1, "2026-02-28"],
    ["2028-01-31", 1, "2028-02-29"],
    ["2026-01-31", 2, "2026-03-31"],
    ["2026-12-31", 2, "2027-02-28"],
    ["2026-03-30", -1, "2026-02-28"],
    ["2028-02-29", 12, "2029-02-28"],
    ["2026-01-15", -1, "2025-12-15"],
  ])("moves %s by %i to %s", (from, months, to) => expect(addMonths(from, months)).toBe(to));
});

describe("addDays and daysBetween", () => {
  it.each([
    ["2026-12-31", 1, "2027-01-01"],
    ["2028-02-28", 1, "2028-02-29"],
    ["2026-03-01", -1, "2026-02-28"],
    ["2026-01-01", 365, "2027-01-01"],
  ])("agree about %s and %i days", (from, days, to) => {
    expect(addDays(from, days)).toBe(to);
    expect(daysBetween(from, to)).toBe(days);
  });
});

describe("todayInManila", () => {
  it("changes at midnight in Manila, which is 16:00 UTC", () => {
    expect(todayInManila(new Date("2026-12-24T15:59:59Z"))).toBe("2026-12-24");
    expect(todayInManila(new Date("2026-12-24T16:00:00Z"))).toBe("2026-12-25");
    expect(todayInManila(new Date("2026-12-31T23:00:00Z"))).toBe("2027-01-01");
  });
});

describe("momentInManila", () => {
  it("is eight hours before the same time in London, also across midnight and in summer", () => {
    expect(momentInManila("2026-12-28", "09:00")).toBe("2026-12-28T01:00:00.000Z");
    expect(momentInManila("2027-01-01", "07:59")).toBe("2026-12-31T23:59:00.000Z");
    expect(momentInManila("2027-07-01", "09:00")).toBe("2027-07-01T01:00:00.000Z");
  });
  it("is on the same day in Manila", () => {
    for (const time of ["00:00", "12:00", "23:59"]) {
      expect(todayInManila(new Date(momentInManila("2028-02-29", time)))).toBe("2028-02-29");
    }
  });
});

describe("formatClockTime", () => {
  it.each([
    ["09:00", "9:00 AM"],
    ["12:00", "12:00 PM"],
    ["18:30", "6:30 PM"],
  ])("writes %s as %s in both languages", (time, text) => {
    for (const language of ["en", "fil"] as const) {
      expect(formatClockTime(time, language).replace(/\s/g, " ")).toBe(text);
    }
  });
});

describe("date schemas", () => {
  it("accept real dates and months only", () => {
    expect(localDateSchema.safeParse("2028-02-29").success).toBe(true);
    expect(localDateSchema.safeParse("2026-02-29").success).toBe(false);
    expect(localDateSchema.safeParse("28/12/2026").success).toBe(false);
    expect(monthSchema.safeParse("2026-12").success).toBe(true);
    expect(monthSchema.safeParse("2026-13").success).toBe(false);
    expect(clockTimeSchema.safeParse("23:59").success).toBe(true);
    for (const time of ["24:00", "9:00", "09:60"]) expect(clockTimeSchema.safeParse(time).success).toBe(false);
  });
});

describe("formatLocalDate", () => {
  it("shows the same day in both languages", () => {
    expect(formatLocalDate("2026-12-28", "en")).toBe("Dec 28, 2026");
    expect(formatLocalDate("2026-12-28", "fil")).toBe("Dis 28, 2026");
    expect(formatLocalDate("2027-01-01", "en")).toBe("Jan 1, 2027");
    expect(formatLocalDate("2026-12-28", "en", "short")).toBe("Dec 28");
    expect(formatLocalDate("2026-12-28", "fil", "short")).toBe("Dis 28");
    expect(formatLocalDate("2026-12-28", "en", "weekday")).toBe("Mon, Dec 28");
  });
});
