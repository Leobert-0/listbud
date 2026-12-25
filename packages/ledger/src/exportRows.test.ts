import { type Bill, type Expense, type Payment, sumCentavos } from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { decimalPesos, exportRows, toCsv } from "./exportRows";
import { ledgerEntries } from "./ledgerEntries";

const synced = { householdId: "h", rev: 0, updatedAt: "2026-12-01T00:00:00.000Z", deletedAt: null };
const bill: Bill = {
  id: "b1",
  name: "Meralco",
  provider: null,
  categoryId: "electricity",
  defaultAmountCentavos: null,
  recurrence: { frequency: "monthly", firstDueOn: "2026-12-10", lastDueOn: null },
  reminderDays: [],
  accountLabel: null,
  notes: "",
  ...synced,
};
const payment: Payment = {
  id: "p1",
  billPeriodId: "b1_2026-12-10",
  amountCentavos: 2450_75,
  paidOn: "2026-12-09",
  method: "gcash",
  paidBy: "u1",
  reference: "0012",
  note: "",
  ...synced,
};
const expense: Expense = {
  id: "e1",
  amountCentavos: 100_05,
  categoryId: "groceries",
  spentOn: "2026-12-02",
  merchant: "Aling Niña",
  method: "cash",
  paidBy: null,
  note: "bigas",
  ...synced,
};
const input = {
  bills: [bill],
  payments: [
    payment,
    { ...payment, id: "p2", paidOn: "2027-01-02" },
    { ...payment, id: "p3", billPeriodId: "gone_2026-12-10" },
  ],
  expenses: [expense, { ...expense, id: "e2", deletedAt: "2026-12-03T00:00:00.000Z" }],
  from: "2026-12-01",
  to: "2026-12-31",
};

describe("exportRows", () => {
  it("has the details of every ledger entry of the range, oldest first", () => {
    expect(exportRows(input)).toEqual([
      {
        date: "2026-12-02",
        categoryId: "groceries",
        amount: 100_05,
        source: "expense",
        name: "Aling Niña",
        method: "cash",
        paidBy: null,
        reference: "",
        note: "bigas",
      },
      expect.objectContaining({
        date: "2026-12-09",
        name: "Meralco",
        method: "gcash",
        paidBy: "u1",
        reference: "0012",
      }),
      // Its bill is gone. The money was still spent.
      expect.objectContaining({ name: "", categoryId: "other", amount: 2450_75 }),
    ]);
  });

  it("adds up to the same total as the app", () => {
    const total = (rows: { amount: number }[]) => sumCentavos(rows.map(({ amount }) => amount));
    expect(total(exportRows(input))).toBe(total(ledgerEntries(input)));
  });
});

describe("decimalPesos", () => {
  it.each([
    [2450_75, "2450.75"],
    [5, "0.05"],
    [100, "1.00"],
    [999_999_999_99, "999999999.99"],
  ])("writes %i centavos as %s", (amount, text) => expect(decimalPesos(amount)).toBe(text));
});

describe("toCsv", () => {
  it("starts with a byte order mark and keeps ñ and ₱", () => {
    expect(toCsv([["Niña", "₱"]])).toBe("\uFEFFNiña,₱\r\n");
  });

  it.each([
    ["=1+1", "'=1+1"],
    ["+63 917", "'+63 917"],
    ["-5", "'-5"],
    ["@home", "'@home"],
    ["\t=1", "'\t=1"],
    ['=A("x",1)', `"'=A(""x"",1)"`],
    ["a, b", '"a, b"'],
    ['12" pizza', '"12"" pizza"'],
    ["two\nlines", '"two\nlines"'],
    ["a = b", "a = b"],
  ])("writes the cell %j as %j", (text, written) => expect(toCsv([[text]])).toBe(`\uFEFF${written}\r\n`));
});
