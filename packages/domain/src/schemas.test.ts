import { describe, expect, it } from "vitest";
import type { z } from "zod";
import {
  billInputSchema,
  billPeriodSchema,
  budgetInputSchema,
  customCategoryInputSchema,
  expenseInputSchema,
  expenseSchema,
  householdInputSchema,
  newId,
  parseBackup,
  paymentInputSchema,
  receiptInputSchema,
} from "./index";

const synced = { householdId: "h1", rev: 0, updatedAt: "2026-12-25T00:00:00.000Z", deletedAt: null };
const expense = { amountCentavos: 128450, categoryId: "groceries", spentOn: "2026-12-24" };
const bill = {
  name: "Electricity",
  categoryId: "electricity",
  recurrence: { frequency: "monthly", firstDueOn: "2026-10-28" },
};
const payment = { billPeriodId: "b1_2026-12-28", amountCentavos: 245075, paidOn: "2026-12-26" };
const period = { id: "b1_2026-12-28", billId: "b1", dueOn: "2026-12-28", amountCentavos: null, ...synced };
const receipt = {
  id: "r1",
  kind: "bill",
  mimeType: "image/jpeg",
  sizeBytes: 1000,
  capturedAt: "2026-12-25T00:00:00.000Z",
};

/** The message is a translation key, and the form shows it under this field. */
const rejection = (schema: z.ZodType, value: unknown) => {
  const issue = schema.safeParse(value).error?.issues[0];
  return issue && `${issue.path.join(".")} ${issue.message}`;
};

describe("what the forms refuse", () => {
  it.each([
    [expenseInputSchema, { ...expense, amountCentavos: 0 }, "amountCentavos errors:amount.aboveZero"],
    [expenseInputSchema, { ...expense, categoryId: "" }, "categoryId errors:category.required"],
    [expenseInputSchema, { ...expense, categoryId: "grocery" }, "categoryId errors:category.required"],
    [expenseInputSchema, { ...expense, spentOn: "2026-02-30" }, "spentOn errors:date.invalid"],
    [billInputSchema, { ...bill, name: "  " }, "name errors:name.required"],
    [billInputSchema, { ...bill, defaultAmountCentavos: 0 }, "defaultAmountCentavos errors:amount.aboveZero"],
    [
      billInputSchema,
      { ...bill, recurrence: { frequency: "monthly", firstDueOn: "soon" } },
      "recurrence.firstDueOn errors:date.invalid",
    ],
    [paymentInputSchema, { ...payment, amountCentavos: 0 }, "amountCentavos errors:amount.aboveZero"],
    [
      budgetInputSchema,
      { categoryId: null, fromMonth: "December", amountCentavos: 100 },
      "fromMonth errors:month.invalid",
    ],
    [customCategoryInputSchema, { name: "", kind: "expense", icon: "package" }, "name errors:name.required"],
    [householdInputSchema, { name: "Reyes", displayName: "" }, "displayName errors:name.required"],
  ])("case %#: %o", (schema, value, expected) => expect(rejection(schema, value)).toBe(expected));

  it.each([
    [expenseInputSchema, { ...expense, amountCentavos: 1284.5 }],
    [expenseInputSchema, { ...expense, method: "cheque" }],
    [billInputSchema, { ...bill, recurrence: { frequency: "daily", firstDueOn: "2026-10-28" } }],
    [receiptInputSchema, { ...receipt, mimeType: "image/png" }],
    [billPeriodSchema, { ...period, id: "b1_2026-12-29" }],
    [expenseSchema, { ...expense, ...synced }],
  ])("wrong data, case %#", (schema, value) => expect(schema.safeParse(value).success).toBe(false));
});

describe("what the forms accept", () => {
  it("fills in what was left out", () => {
    expect(expenseInputSchema.parse(expense)).toEqual({
      ...expense,
      merchant: "",
      method: "cash",
      paidBy: null,
      note: "",
    });
    expect(billInputSchema.parse(bill).recurrence.lastDueOn).toBeNull();
    expect(paymentInputSchema.parse(payment).reference).toBeNull();
  });
  it("takes a custom category by its ID", () => {
    expect(expenseInputSchema.safeParse({ ...expense, categoryId: newId() }).success).toBe(true);
  });
  it("takes a bill period without an amount", () => {
    expect(billPeriodSchema.parse(period)).toMatchObject({ amountCentavos: null, usage: null });
  });
});

describe("parseBackup", () => {
  const synced = { householdId: "h", rev: 0, updatedAt: "2026-12-01T00:00:00.000Z", deletedAt: null };
  const none = {
    bills: [],
    billPeriods: [],
    payments: [],
    receipts: [],
    customCategories: [],
    categoryPreferences: [],
  };
  const budget = { id: "b", categoryId: "groceries", fromMonth: "2026-12", amountCentavos: 100, ...synced };
  const backup = {
    app: "listbud",
    version: 1,
    createdAt: "2026-12-25T00:00:00.000Z",
    household: { id: "h", name: "Test household", currency: "PHP", createdBy: null },
    members: [
      { householdId: "h", userId: "u", displayName: "Ana", role: "owner", joinedAt: "2026-12-01T00:00:00.000Z" },
    ],
    records: { ...none, expenses: [], budgets: [budget] },
  };
  const reasonFor = (content: unknown) => {
    const result = parseBackup(typeof content === "string" ? content : JSON.stringify(content));
    return result.ok ? null : result.error.messageKey;
  };

  it("reads a good one", () => expect(reasonFor(backup)).toBeNull());

  it.each([
    ["not JSON", "a photo"],
    ["another kind of file", { name: "package.json" }],
    ["a part of a file", JSON.stringify(backup).slice(0, -20)],
    ["a missing list", { ...backup, records: none }],
    [
      "an amount that is not whole",
      { ...backup, records: { ...backup.records, budgets: [{ ...budget, amountCentavos: 1.5 }] } },
    ],
    [
      "a record of another household",
      { ...backup, records: { ...backup.records, budgets: [{ ...budget, householdId: "x" }] } },
    ],
    ["no owner", { ...backup, members: [] }],
  ])("refuses %s", (_, content) => expect(reasonFor(content)).toBe("errors:backup.invalid"));

  it("says when the app is too old for it", () =>
    expect(reasonFor({ app: "listbud", version: 2 })).toBe("errors:backup.newer"));
});
