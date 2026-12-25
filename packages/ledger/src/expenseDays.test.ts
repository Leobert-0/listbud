import { expenseSchema } from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { expenseDays } from "./expenseDays";
import { lastDayOf } from "./monthTotals";

const expense = (id: string, spentOn: string, amountCentavos: number) =>
  expenseSchema.parse({
    id,
    amountCentavos,
    categoryId: "groceries",
    spentOn,
    householdId: "h",
    rev: 0,
    updatedAt: "2026-12-25T00:00:00Z",
    deletedAt: null,
  });

describe("expenseDays", () => {
  it("groups by day, latest first, with the total of each day and the rows in their own order", () => {
    const days = expenseDays([
      expense("c", "2026-12-24", 100_25),
      expense("d", "2026-12-25", 50_00),
      expense("a", "2026-12-24", 13_50),
    ]);
    expect(days.map(({ date, total, expenses }) => [date, total, expenses.map(({ id }) => id)])).toEqual([
      ["2026-12-25", 50_00, ["d"]],
      ["2026-12-24", 113_75, ["c", "a"]],
    ]);
  });

  it("is empty without expenses", () => {
    expect(expenseDays([])).toEqual([]);
  });
});

describe("lastDayOf", () => {
  it.each([
    ["2026-12", "2026-12-31"],
    ["2027-02", "2027-02-28"],
    ["2028-02", "2028-02-29"],
  ])("%s ends on %s", (month, day) => {
    expect(lastDayOf(month)).toBe(day);
  });
});
