import { describe, expect, it } from "vitest";
import type { LedgerEntry } from "./ledgerEntries";
import { monthReport, reportMonths } from "./monthReport";

const TODAY = "2026-12-25";
const categoryIds = new Set(["groceries", "electricity", "other"]);
const entry = (date: string, amount: number, categoryId = "groceries"): LedgerEntry => ({
  id: `${date}-${amount}`,
  date,
  amount,
  categoryId,
  source: "expense",
});
const reportOf = (month: string, ...entries: LedgerEntry[]) =>
  monthReport(entries, { month, today: TODAY, categoryIds });

describe("the report of a month", () => {
  it("adds up only that month, by category", () => {
    const report = reportOf(
      "2026-11",
      entry("2026-10-31", 1_00),
      entry("2026-11-01", 2_00),
      entry("2026-11-30", 6_00, "electricity"),
      entry("2026-12-01", 8_00),
    );
    expect(report.spent).toBe(8_00);
    expect(report.byCategory.categories).toEqual([
      { categoryId: "electricity", amount: 6_00, share: 0.75 },
      { categoryId: "groceries", amount: 2_00, share: 0.25 },
    ]);
  });

  it("compares the month that is not over with the same days, and an earlier one with the whole month", () => {
    const entries = [entry("2026-10-31", 1_00), entry("2026-11-25", 2_00), entry("2026-11-26", 4_00)];
    expect(reportOf("2026-12", ...entries).earlier).toEqual({ month: "2026-11", amount: 2_00 });
    expect(reportOf("2026-11", ...entries).earlier).toEqual({ month: "2026-10", amount: 1_00 });
    expect(reportOf("2026-10", ...entries).earlier).toBeNull();
  });

  it("keeps the latest six months in the chart, and moves them only for an older month", () => {
    const monthsOf = (month: string) => reportOf(month).months.map((total) => total.month);
    expect(monthsOf("2026-07")).toEqual(["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"]);
    expect(monthsOf("2026-06")).toEqual(["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"]);
  });
});

describe("a chart of twelve months", () => {
  it("has a year, and every month of it can be chosen", () => {
    const { months } = monthReport([], { month: "2026-12", today: TODAY, categoryIds, count: 12 });
    expect(months.map((total) => total.month)).toEqual(reportMonths([], TODAY, 12).reverse());
    expect(months).toHaveLength(12);
    expect(months[0]?.month).toBe("2026-01");
  });
});

describe("the months to choose from", () => {
  it("goes back to the first record, without leaving out an empty month", () => {
    expect(reportMonths([entry("2026-12-01", 1_00), entry("2026-05-31", 1_00)], TODAY)).toEqual(
      ["12", "11", "10", "09", "08", "07", "06", "05"].map((month) => `2026-${month}`),
    );
  });

  it("has the months of the chart when there are few records", () => {
    expect(reportMonths([], "2026-02-10").at(-1)).toBe("2025-09");
    expect(reportMonths([entry("2026-02-01", 1_00)], "2026-02-10")).toHaveLength(6);
  });
});
