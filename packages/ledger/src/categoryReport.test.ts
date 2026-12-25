import { type Bill, type BillPeriod, billPeriodSchema, billSchema } from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { categoryReport, usageByMonth } from "./categoryReport";
import type { LedgerEntry } from "./ledgerEntries";
import { monthReport } from "./monthReport";
import { billPeriodId } from "./recurrence";

const categoryIds = new Set(["groceries", "electricity", "other"]);
const entry = (id: string, date: string, amount: number, categoryId = "groceries"): LedgerEntry => ({
  id,
  date,
  amount,
  categoryId,
  source: "expense",
});
const entries = [
  entry("a", "2026-11-02", 1_00),
  entry("b", "2026-11-20", 2_00),
  entry("c", "2026-11-20", 4_00, "deleted-category"),
  entry("d", "2026-12-01", 8_00),
  entry("e", "2026-11-05", 16_00, "other"),
];

describe("one category", () => {
  const reportOf = (categoryId: string, count = 6) =>
    categoryReport(entries, { categoryId, month: "2026-11", count, categoryIds });

  it("has the records of the month, latest first, and a trend that ends there", () => {
    const report = reportOf("groceries");
    expect(report.spent).toBe(3_00);
    expect(report.entries.map(({ id }) => id)).toEqual(["b", "a"]);
    expect(report.months).toHaveLength(6);
    expect(report.months.at(-1)).toEqual({ month: "2026-11", amount: 3_00 });
    expect(reportOf("groceries", 12).months[0]?.month).toBe("2025-12");
  });

  it("agrees with the report of the month, also about a category that was deleted", () => {
    const { byCategory } = monthReport(entries, { month: "2026-11", today: "2026-12-25", categoryIds });
    expect(byCategory.categories).toHaveLength(2);
    for (const { categoryId, amount } of byCategory.categories) expect(reportOf(categoryId).spent).toBe(amount);
  });
});

describe("usage", () => {
  const synced = { householdId: "h", rev: 1, updatedAt: "2026-12-01T00:00:00.000Z", deletedAt: null };
  const bill = (id: string, categoryId = "electricity"): Bill =>
    billSchema.parse({
      id,
      name: id,
      categoryId,
      recurrence: { frequency: "monthly", firstDueOn: "2026-10-28" },
      ...synced,
    });
  const period = (billId: string, dueOn: string, amountCentavos: number | null, quantity: number | null): BillPeriod =>
    billPeriodSchema.parse({
      id: billPeriodId(billId, dueOn),
      billId,
      dueOn,
      amountCentavos,
      usage: quantity === null ? null : { quantity, unit: "kWh" },
      ...synced,
    });
  const usageOf = (...periods: BillPeriod[]) =>
    usageByMonth({
      bills: [bill("a"), bill("b"), bill("water", "water")],
      periods,
      categoryId: "electricity",
      unit: "kWh",
      months: ["2026-10", "2026-11", "2026-12"],
    });

  it("divides the amount by the usage, to the centavo", () => {
    expect(usageOf(period("a", "2026-12-28", 2450_75, 211))).toEqual([
      { month: "2026-12", quantity: 211, perUnit: 11_61 },
    ]);
  });

  it("adds two meters, and leaves out other categories, other months and bills without a usage", () => {
    expect(
      usageOf(
        period("a", "2026-11-28", 1000_00, 100.1),
        period("b", "2026-11-05", 500_00, 50.2),
        period("water", "2026-11-05", 500_00, 18),
        period("a", "2026-09-28", 500_00, 50),
        period("a", "2026-10-28", 500_00, null),
      ),
    ).toEqual([{ month: "2026-11", quantity: 150.3, perUnit: 9_98 }]);
  });

  it("has no price without an amount, or when nothing was used", () => {
    expect(usageOf(period("a", "2026-11-28", null, 100), period("a", "2026-12-28", 100_00, 0))).toEqual([
      { month: "2026-11", quantity: 100, perUnit: null },
      { month: "2026-12", quantity: 0, perUnit: null },
    ]);
  });
});
