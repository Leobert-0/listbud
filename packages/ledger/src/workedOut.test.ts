import {
  type Bill,
  type Budget,
  billSchema,
  budgetSchema,
  type Expense,
  expenseSchema,
  type Payment,
  parsePesos,
  paymentSchema,
} from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { balance } from "./balance";
import { budgetChange, budgetsOf, budgetUse } from "./budgetUse";
import { categoryTotals } from "./categoryTotals";
import { type LedgerEntry, ledgerEntries } from "./ledgerEntries";
import { monthsUpTo, monthTotals, sameDaysLastMonth } from "./monthTotals";
import { billPeriodId } from "./recurrence";

/**
 * An invented household whose totals were worked out outside this code, with exact decimals.
 * The text is a CSV: paste it into a spreadsheet to check the numbers below by hand.
 */
const HOUSEHOLD = `
2026-10-01,payment,rent,8500.00
2026-10-04,expense,groceries,1284.35
2026-10-09,expense,transport,58.50
2026-10-12,payment,electricity,2310.17
2026-10-15,expense,eating-out,412.05
2026-10-31,expense,groceries,999.99
2026-11-01,payment,rent,8500.00
2026-11-02,expense,groceries,1530.10
2026-11-08,expense,health,275.45
2026-11-14,payment,electricity,1000.00
2026-11-20,payment,electricity,1187.63
2026-11-25,expense,transport,0.05
2026-11-26,expense,groceries,845.20
2026-11-30,expense,eating-out,389.90
2026-12-01,payment,rent,8500.00
2026-12-03,expense,groceries,2105.33
2026-12-06,expense,cooking-gas,1145.00
2026-12-10,expense,transport,62.75
2026-12-12,payment,water,498.12
2026-12-15,expense,groceries,1873.29
2026-12-18,expense,eating-out,640.00
2026-12-19,expense,health,1.01
2026-12-20,payment,electricity,2450.75
2026-12-22,expense,groceries,1021.38
2026-12-24,expense,home-supplies,87.60
2026-12-25,expense,other,300.10
2026-12-25,payment,internet,1699.00
2026-12-25,expense,pets,150.45
`;
const TODAY = "2026-12-25";
const synced = { householdId: "h", rev: 1, updatedAt: "2026-12-01T00:00:00.000Z", deletedAt: null };
const deletedAt = "2026-12-26T00:00:00.000Z";

const bills: Bill[] = [];
const payments: Payment[] = [];
const expenses: Expense[] = [];
for (const [index, line] of HOUSEHOLD.trim().split("\n").entries()) {
  const [date = "", kind, name = "", pesos = ""] = line.split(",");
  const shared = { id: `r${index}`, amountCentavos: parsePesos(pesos), ...synced };
  if (kind === "expense") {
    const categoryId = name === "pets" ? "01KXDEVETEDCATEG0RYPETS000" : name;
    expenses.push(expenseSchema.parse({ ...shared, categoryId, spentOn: date }));
  } else {
    // Each bill has its category as its ID.
    const recurrence = { frequency: "monthly", firstDueOn: "2026-10-01" };
    if (!bills.some(({ id }) => id === name)) {
      bills.push(billSchema.parse({ id: name, name, categoryId: name, recurrence, ...synced }));
    }
    payments.push(paymentSchema.parse({ ...shared, billPeriodId: billPeriodId(name, date), paidOn: date }));
  }
}
// Records that must not count.
expenses.push(expenseSchema.parse({ ...expenses[0], id: "gone", categoryId: "groceries", spentOn: TODAY, deletedAt }));
payments.push(paymentSchema.parse({ ...payments[0], id: "gone too", paidOn: TODAY, deletedAt }));

const entries = ledgerEntries({ bills, payments, expenses, from: "2026-10-01", to: "2026-12-31" });
const december = entries.filter(({ date }) => date >= "2026-12-01");
const existing = new Set([
  ...["rent", "groceries", "electricity", "internet", "cooking-gas", "eating-out", "water", "other"],
  ...["home-supplies", "transport", "health"],
]);

describe("a household that was worked out by hand", () => {
  it("has the right total for every month", () => {
    expect(monthTotals(entries, monthsUpTo(TODAY, 4))).toEqual([
      { month: "2026-09", amount: 0 },
      { month: "2026-10", amount: 13_565_06 },
      { month: "2026-11", amount: 13_728_33 },
      { month: "2026-12", amount: 20_534_78 },
    ]);
  });

  it("compares with 1 to 25 November", () => {
    expect(sameDaysLastMonth(entries, TODAY)).toEqual({ month: "2026-11", amount: 12_493_23 });
  });

  it("has the right total for every category, the largest first", () => {
    const { categories, smaller } = categoryTotals(december, existing);
    expect(categories.map(({ categoryId, amount }) => [categoryId, amount])).toEqual([
      ["rent", 8500_00],
      ["groceries", 5000_00],
      ["electricity", 2450_75],
      ["internet", 1699_00],
      ["cooking-gas", 1145_00],
      ["eating-out", 640_00],
      ["water", 498_12],
      // 300.10, and 150.45 of a category that was deleted.
      ["other", 450_55],
    ]);
    // Home supplies 87.60, transport 62.75 and health 1.01.
    expect(smaller).toMatchObject({ count: 3, amount: 151_36 });
    const amounts = [...categories, ...(smaller ? [smaller] : [])];
    expect(amounts.reduce((sum, { amount }) => sum + amount, 0)).toBe(20_534_78);
    expect(amounts.reduce((sum, { share }) => sum + share, 0)).toBeCloseTo(1);
  });
});

const entry = (categoryId: string, amount: number, date = "2026-12-10"): LedgerEntry => ({
  id: `${categoryId}-${date}-${amount}`,
  categoryId,
  amount,
  date,
  source: "expense",
});

describe("categoryTotals", () => {
  const ids = ["a", "b", "c", "d", "e", "f", "g", "h", "i"];
  it("shows small categories by name when there are eight or fewer", () => {
    const list = [entry("a", 1000_00), entry("b", 1), entry("c", 1)];
    expect(categoryTotals(list, new Set(ids))).toMatchObject({ smaller: null, categories: { length: 3 } });
  });
  it("does not hide a single small category under another name", () => {
    const list = ids.map((id) => entry(id, id === "i" ? 1 : 1000_00));
    expect(categoryTotals(list, new Set(ids)).smaller).toBeNull();
  });
  it("is empty without records", () => {
    expect(categoryTotals([], new Set(ids))).toEqual({ categories: [], smaller: null });
  });
});

describe("budgets", () => {
  const budget = (id: string, change: Partial<Budget>): Budget =>
    budgetSchema.parse({
      id,
      categoryId: "groceries",
      fromMonth: "2026-10",
      amountCentavos: 5000_00,
      ...synced,
      ...change,
    });

  it("applies until a later one replaces it", () => {
    const budgets = [
      budget("raised", { fromMonth: "2026-12", amountCentavos: 6000_00 }),
      budget("first", {}),
      budget("deleted", { fromMonth: "2026-11", deletedAt }),
    ];
    const idIn = (month: string) => budgetsOf(budgets, month).map(({ id }) => id);
    expect([idIn("2026-09"), idIn("2026-11"), idIn("2026-12"), idIn("2027-05")]).toEqual([
      [],
      ["first"],
      ["raised"],
      ["raised"],
    ]);
  });

  it("knows what is left and what is over, with the overall budget first", () => {
    const budgets = [
      budget("groceries", {}),
      budget("eating", { categoryId: "eating-out", amountCentavos: 600_00 }),
      budget("health", { categoryId: "health", amountCentavos: 1000_00 }),
      budget("all", { categoryId: null, amountCentavos: 30_000_00 }),
    ];
    expect(
      budgetUse(budgets, entries, { month: "2026-12", categoryIds: existing }).map(({ budget: { id }, ...use }) => ({
        id,
        ...use,
      })),
    ).toEqual([
      { id: "all", spent: 20_534_78, left: 9_465_22, over: 0, state: "normal" },
      { id: "eating", spent: 640_00, left: 0, over: 40_00, state: "over" },
      { id: "groceries", spent: 5000_00, left: 0, over: 0, state: "near" },
      { id: "health", spent: 1_01, left: 998_99, over: 0, state: "normal" },
    ]);
  });

  it("counts a deleted category under other, the same as the reports do", () => {
    const uses = budgetUse([budget("other", { categoryId: "other" })], entries, {
      month: "2026-12",
      categoryIds: existing,
    });
    expect(uses[0]?.spent).toBe(450_55);
  });

  it("changes a limit from the chosen month on, and leaves the months before alone", () => {
    const budgets = [budget("first", {}), budget("overall", { categoryId: null, fromMonth: "2026-12" })];
    const change = { categoryId: "groceries", amountCentavos: 7000_00 };
    expect(budgetChange(budgets, { ...change, month: "2026-12" })).toEqual({
      categoryId: "groceries",
      fromMonth: "2026-12",
      amountCentavos: 7000_00,
    });
    expect(budgetChange(budgets, { ...change, month: "2026-10" })).toMatchObject({ id: "first" });
    expect(budgetChange(budgets, { ...change, categoryId: null, month: "2026-12" })).toMatchObject({ id: "overall" });
  });

  it.each([
    [79_99, "normal"],
    [80_00, "near"],
    [100_00, "near"],
    [100_01, "over"],
  ])("is right at the edges: %i of 10000 centavos is %s", (spent, state) => {
    const [use] = budgetUse(
      [budget("b", { amountCentavos: 100_00 })],
      [entry("groceries", spent), entry("groceries", 50_00, "2026-11-30")],
      { month: "2026-12", categoryIds: existing },
    );
    expect(use).toMatchObject({ spent, state });
  });
});

describe("balance", () => {
  it("is what is left, never below zero, and unknown without an amount", () => {
    expect([balance(2450_75, 1950_75), balance(100_00, 120_00), balance(null, 50_00)]).toEqual([500_00, 0, null]);
  });
});
