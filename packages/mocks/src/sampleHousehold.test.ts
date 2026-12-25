import {
  addDays,
  billPeriodSchema,
  billSchema,
  budgetSchema,
  expenseSchema,
  formatPesos,
  householdSchema,
  memberSchema,
  paymentSchema,
  receiptSchema,
  sumCentavos,
} from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { createSampleHousehold } from "./sampleHousehold";

const today = "2026-12-25";
const sample = createSampleHousehold({ seed: 1, today });

/** Month ends and a leap day, where date sums go wrong. */
const days = [today, "2026-12-01", "2027-01-31", "2027-03-01", "2027-03-31", "2028-02-29"];

describe("the Reyes household", () => {
  it("has the size that build-plan.md asks for", () => {
    expect(sample.bills).toHaveLength(6);
    expect(sample.billPeriods).toHaveLength(18);
    expect(sample.expenses).toHaveLength(60);
    expect(sample.receipts).toHaveLength(12);
    expect(sample.receiptImages.map(({ receiptId }) => receiptId)).toEqual(sample.receipts.map(({ id }) => id));
  });

  it.each(days)("passes every schema unchanged when today is %s", (day) => {
    const made = createSampleHousehold({ seed: 1, today: day });
    expect(householdSchema.parse(made.household)).toEqual(made.household);
    expect(memberSchema.array().parse(made.members)).toEqual(made.members);
    expect(billSchema.array().parse(made.bills)).toEqual(made.bills);
    expect(billPeriodSchema.array().parse(made.billPeriods)).toEqual(made.billPeriods);
    expect(paymentSchema.array().parse(made.payments)).toEqual(made.payments);
    expect(expenseSchema.array().parse(made.expenses)).toEqual(made.expenses);
    expect(receiptSchema.array().parse(made.receipts)).toEqual(made.receipts);
    expect(budgetSchema.array().parse(made.budgets)).toEqual(made.budgets);
  });

  it.each(days)("has no payment, expense or receipt from the future when today is %s", (day) => {
    const { payments, expenses, receipts } = createSampleHousehold({ seed: 1, today: day });
    const dates = [
      ...payments.map(({ paidOn }) => paidOn),
      ...expenses.map(({ spentOn }) => spentOn),
      ...receipts.map(({ capturedAt }) => capturedAt.slice(0, 10)),
    ];
    expect(dates.filter((date) => date > day)).toEqual([]);
  });

  it("is the same for the same seed and different for another", () => {
    expect(createSampleHousehold({ seed: 1, today })).toEqual(sample);
    expect(createSampleHousehold({ seed: 2, today }).expenses).not.toEqual(sample.expenses);
  });

  it("uses every ID once, and links only to records that exist", () => {
    const { bills, billPeriods, payments, expenses, receipts, budgets } = sample;
    const ids = [bills, billPeriods, payments, expenses, receipts, budgets].flatMap((rows) => rows.map(({ id }) => id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const { billId } of billPeriods) expect(ids).toContain(billId);
    for (const { billPeriodId } of payments) expect(ids).toContain(billPeriodId);
    expect(receipts.filter(({ linkedTo }) => linkedTo === null)).toHaveLength(1);
    for (const { linkedTo } of receipts) if (linkedTo) expect(ids).toContain(linkedTo.id);
  });

  it("draws the record's own amount on a receipt, and says that it is not real", () => {
    const [receipt] = sample.receipts;
    const period = sample.billPeriods.find(({ id }) => id === receipt?.linkedTo?.id);
    expect(sample.receiptImages[0]?.svg).toContain(formatPesos(period?.amountCentavos ?? 0));
    for (const { svg } of sample.receiptImages) expect(svg).toContain("NOT A REAL RECEIPT");
  });
});

describe("the bills on 25 December", () => {
  const current = (name: string) => {
    const bill = sample.bills.find((candidate) => candidate.name === name);
    const period = sample.billPeriods.findLast(({ billId }) => billId === bill?.id);
    const paid = sample.payments.filter(({ billPeriodId }) => billPeriodId === period?.id);
    return {
      dueOn: period?.dueOn,
      amount: period?.amountCentavos,
      paid: sumCentavos(paid.map(({ amountCentavos }) => amountCentavos)),
    };
  };

  it.each([
    ["Electricity", { dueOn: "2026-12-28", amount: 2450_75, paid: 0 }],
    ["Internet", { dueOn: "2026-12-20", amount: 1699_00, paid: 0 }],
    ["Water", { dueOn: addDays(today, 6), amount: null, paid: 0 }],
    ["Rent", { dueOn: "2026-12-01", amount: 9500_00, paid: 9500_00 }],
    ["School fees", { dueOn: "2027-01-04", amount: 4200_00, paid: 2000_00 }],
    ["Postpaid plan", { dueOn: "2027-01-07", amount: 599_00, paid: 0 }],
  ])("%s shows its own state", (name, expected) => expect(current(name)).toEqual(expected));
});
