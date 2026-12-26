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
  syncConflictSchema,
} from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { createSampleHousehold } from "./sampleHousehold";

const today = "2026-12-25";
const sample = createSampleHousehold({ seed: 1, today });

/** Month ends and a leap day, where date sums go wrong. */
const days = [today, "2026-12-01", "2027-01-31", "2027-03-01", "2027-03-31", "2028-02-29"];

describe("the Reyes household", () => {
  it("has six months of records", () => {
    expect(sample.bills).toHaveLength(6);
    expect(sample.billPeriods).toHaveLength(36);
    expect(sample.expenses).toHaveLength(126);
    expect(new Set(sample.expenses.map(({ spentOn }) => spentOn.slice(0, 7))).size).toBe(6);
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

describe("the story of the household", () => {
  it.each(days)("has groceries over their budget in one month only when today is %s", (day) => {
    const { expenses, budgets } = createSampleHousehold({ seed: 1, today: day });
    const totals = new Map<string, number>();
    for (const { categoryId, spentOn, amountCentavos } of expenses) {
      const month = spentOn.slice(0, 7);
      if (categoryId === "groceries") totals.set(month, (totals.get(month) ?? 0) + amountCentavos);
    }
    expect([...totals.values()].filter((total) => total > (budgets[0]?.amountCentavos ?? 0))).toHaveLength(1);
  });

  it("has electricity that costs more every month, and then less", () => {
    const amounts = sample.billPeriods
      .filter(({ billId }) => billId === sample.bills[0]?.id)
      .map(({ amountCentavos }) => amountCentavos ?? 0);
    const highest = amounts.indexOf(Math.max(...amounts));
    expect(highest).toBe(3);
    expect(amounts.slice(0, 4)).toEqual(amounts.slice(0, 4).sort((a, b) => a - b));
    expect(amounts.slice(3)).toEqual(amounts.slice(3).sort((a, b) => b - a));
  });

  it("has one expense that two phones changed", () => {
    expect(syncConflictSchema.array().parse(sample.conflicts)).toHaveLength(1);
    const [conflict] = sample.conflicts;
    expect(sample.expenses.find(({ id }) => id === conflict?.entityId)).toEqual(conflict?.theirs);
    expect(expenseSchema.parse(conflict?.mine)).not.toEqual(conflict?.theirs);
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
