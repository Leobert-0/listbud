import { describe, expect, it } from "vitest";
import { expensesSearchSchema, filterOf } from "./expenseFilter";

const TODAY = "2027-01-15";

describe("filterOf", () => {
  it("is empty without a search", () => {
    expect(filterOf({}, TODAY)).toEqual({});
  });
  it("knows this month and the month before, also across a year", () => {
    expect(filterOf({ period: "this-month" }, TODAY)).toEqual({ from: "2027-01-01", to: "2027-01-31" });
    expect(filterOf({ period: "last-month" }, TODAY)).toEqual({ from: "2026-12-01", to: "2026-12-31" });
  });
  it("takes one open end, a category and a word", () => {
    expect(filterOf({ from: "2026-12-10", category: "health", q: "botika" }, TODAY)).toEqual({
      from: "2026-12-10",
      categoryId: "health",
      search: "botika",
    });
  });
});

describe("expensesSearchSchema", () => {
  it("leaves out what makes no sense", () => {
    expect(expensesSearchSchema.parse({ period: "soon", from: "2026-13-40", q: "rice" })).toEqual({ q: "rice" });
  });
});
