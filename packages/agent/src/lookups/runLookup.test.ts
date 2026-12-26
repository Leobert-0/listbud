import { describe, expect, it } from "vitest";
import { testRecords } from "../testRecords";
import type { ExpensesFound } from "./findExpenses";
import type { BudgetFound } from "./getBudget";
import type { SpendingFound } from "./getSpending";
import type { BillsFound } from "./listBills";
import { type LookupResult, runLookup } from "./runLookup";

type Found = {
  list_bills: BillsFound;
  get_spending: SpendingFound;
  get_budget: BudgetFound;
  find_expenses: ExpensesFound;
};
function look<Name extends keyof Found>(name: Name, args: unknown): Found[Name] {
  const result = runLookup({ name, args }, testRecords);
  if (!result.ok) throw new Error(result.error.context);
  return result.data satisfies LookupResult as Found[Name];
}
const billIds = (args: object) => look("list_bills", args).rows.map(({ id }) => id);

describe("list_bills", () => {
  it("has overdue first, then by due date, then paid", () => {
    expect(billIds({})).toEqual([
      "net_2026-12-20",
      "light_2026-12-28",
      "solar_2026-12-30",
      "tubig_2026-12-31",
      "tubig_2027-01-31",
      "light_2026-11-28",
    ]);
  });

  it("adds up what is left, and counts the bills without an amount", () => {
    // 1,699.00 + 2,450.75 + (900.00 - 400.00)
    expect(look("list_bills", { to: "2026-12-31" })).toMatchObject({
      leftCentavos: 4649_75,
      withoutAmount: 1,
      count: 5,
    });
    expect(look("list_bills", { status: "paid" })).toMatchObject({ leftCentavos: 0, withoutAmount: 0, count: 1 });
  });

  it("finds by name, by company, and by any word for the category", () => {
    expect(billIds({ search: "pldt" })).toEqual(["net_2026-12-20"]);
    expect(billIds({ search: "wifi" })).toEqual(["net_2026-12-20"]);
    expect(billIds({ search: "the water bill" })).toEqual(["tubig_2026-12-31", "tubig_2027-01-31"]);
    expect(billIds({ search: "electricity" })).toEqual(["light_2026-12-28", "solar_2026-12-30", "light_2026-11-28"]);
    expect(billIds({ search: "gym" })).toEqual([]);
  });

  it("takes a bill with that name before others of its category", () => {
    // "meralco" is also a word for electricity, which the solar panel is.
    expect(billIds({ search: "Meralco", status: "due-soon" })).toEqual(["light_2026-12-28"]);
  });

  it("takes a name with all the words before a shorter one", () => {
    const [first] = testRecords.bills;
    if (!first) throw new Error("There are bills");
    const bills = [
      { ...first, id: "light", name: "Rent" },
      { ...first, id: "net", name: "Rent, Lola's house" },
    ];
    const billsOf = (search: string) => {
      const result = runLookup({ name: "list_bills", args: { search } }, { ...testRecords, bills });
      return (
        result.ok && result.data.name === "list_bills" && [...new Set(result.data.rows.map(({ billId }) => billId))]
      );
    };
    expect(billsOf("rent lola s house")).toEqual(["net"]);
    expect(billsOf("the rent bill")).toEqual(["light"]);
    expect(billsOf("rent")).toEqual(["net", "light"]);
  });

  it("brings the receipts of the bill and of its payments, and nothing private", () => {
    const found = look("list_bills", { search: "Meralco", status: "paid" });
    expect(found.rows[0]?.receiptIds).toEqual(["r1", "r2"]);
    expect(found.records).toContainEqual({ entity: "receipts", id: "r1" });
    expect(JSON.stringify(found)).not.toMatch(/9000123456|4417|someone/);
  });
});

describe("get_spending", () => {
  it("counts payments and expenses, and both ends of the dates", () => {
    // 400.00 + 1,200.25 + 300.00 + 75.00
    const december = look("get_spending", { from: "2026-12-01", to: "2026-12-31" });
    expect(december).toMatchObject({ totalCentavos: 1975_25, count: 4, groups: [], category: null });
    expect(december.records).toHaveLength(4);
    expect(look("get_spending", { from: "2026-12-25", to: "2026-12-25" }).totalCentavos).toBe(300_00);
  });

  it("groups by category and by month, with a deleted category under Other", () => {
    const dates = { from: "2026-11-01", to: "2026-12-31" };
    const byCategory = look("get_spending", { ...dates, groupBy: "category" }).groups;
    expect(byCategory.map(({ label, amountCentavos }) => [label, amountCentavos])).toEqual([
      ["Electricity", 2961_90],
      ["Groceries", 1500_25],
      ["Cooking gas", 950_00],
      ["Other", 75_00],
    ]);
    expect(
      look("get_spending", { ...dates, groupBy: "month" }).groups.map(({ key, amountCentavos }) => [
        key,
        amountCentavos,
      ]),
    ).toEqual([
      ["2026-11", 3511_90],
      ["2026-12", 1975_25],
    ]);
  });

  it("shows no records when there are more than it can show", () => {
    expect(look("get_spending", { from: "2026-11-01", to: "2026-12-31" })).toMatchObject({ count: 6, records: [] });
  });

  it("refuses a category that does not exist, instead of saying that nothing was spent", () => {
    const request = { name: "get_spending", args: { from: "2026-12-01", to: "2026-12-31", categoryId: "yachts" } };
    expect(runLookup(request, testRecords)).toMatchObject({ ok: false, error: { code: "invalid-data" } });
  });
});

it("get_budget says what is left and what is over", () => {
  const { budgets } = look("get_budget", { month: "2026-12" });
  expect(budgets).toEqual([
    {
      category: { id: "groceries", name: "Groceries" },
      limitCentavos: 1400_00,
      spentCentavos: 1500_25,
      leftCentavos: 0,
      overCentavos: 100_25,
    },
    {
      category: { id: "cooking-gas", name: "Cooking gas" },
      limitCentavos: 1000_00,
      spentCentavos: 0,
      leftCentavos: 1000_00,
      overCentavos: 0,
    },
  ]);
  expect(look("get_budget", { month: "2026-10" }).budgets).toEqual([]);
});

it("find_expenses looks in shops and categories, latest first", () => {
  expect(look("find_expenses", { search: "gasul" }).rows).toEqual([
    { id: "e3", merchant: "Apoy LPG", category: "Cooking gas", spentOn: "2026-11-15", amountCentavos: 950_00 },
  ]);
  expect(look("find_expenses", { search: "groceries" })).toMatchObject({ count: 2, totalCentavos: 1500_25 });
  expect(look("find_expenses", { search: "groceries" }).rows.map(({ id }) => id)).toEqual(["e2", "e1"]);
  expect(look("find_expenses", { search: "", from: "2026-12-04" }).rows.map(({ id }) => id)).toEqual(["e2", "e4"]);
});

it.each([
  [{ name: "delete_bill", args: { id: "light" } }],
  [{ name: "get_budget", args: { month: "December" } }],
  [{ name: "get_spending", args: { from: "2026-12-01" } }],
  ["list_bills"],
  [null],
])("refuses %j", (request) => {
  expect(runLookup(request, testRecords).ok).toBe(false);
});
