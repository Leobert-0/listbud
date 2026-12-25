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
