import {
  billPeriodSchema,
  billSchema,
  expenseSchema,
  paymentSchema,
  type Receipt,
  type ReceiptLink,
  receiptSchema,
} from "@listbud/domain";
import { describe, expect, it } from "vitest";
import { filterReceipts, receiptItems, receiptMonths } from "./receiptList";

const synced = { householdId: "h", rev: 1, updatedAt: "2026-12-01T00:00:00.000Z", deletedAt: null };
const recurrence = { frequency: "monthly", firstDueOn: "2026-12-28" };
const records = {
  bills: [
    billSchema.parse({
      id: "b1",
      name: "Electricity",
      provider: "Meralco",
      categoryId: "electricity",
      recurrence,
      ...synced,
    }),
  ],
  periods: [
    billPeriodSchema.parse({
      id: "b1_2026-12-28",
      billId: "b1",
      dueOn: "2026-12-28",
      amountCentavos: 2450_75,
      ...synced,
    }),
    billPeriodSchema.parse({
      id: "gone_2026-12-28",
      billId: "gone",
      dueOn: "2026-12-28",
      amountCentavos: null,
      ...synced,
    }),
  ],
  payments: [
    paymentSchema.parse({
      id: "p1",
      billPeriodId: "b1_2026-12-28",
      amountCentavos: 500_00,
      paidOn: "2026-12-20",
      ...synced,
    }),
  ],
  expenses: [
    expenseSchema.parse({
      id: "e1",
      categoryId: "groceries",
      merchant: "Bayan Public Market",
      amountCentavos: 1284_50,
      spentOn: "2026-12-24",
      ...synced,
    }),
  ],
};

const receipt = (id: string, linkedTo: ReceiptLink | null, capturedAt = "2026-12-24T03:00:00.000Z"): Receipt =>
  receiptSchema.parse({
    id,
    kind: "purchase",
    linkedTo,
    mimeType: "image/jpeg",
    sizeBytes: 1,
    capturedAt,
    uploadStatus: "local",
    ...synced,
  });

const all = receiptItems(
  [
    receipt("bill", { entity: "billPeriod", id: "b1_2026-12-28" }),
    receipt("payment", { entity: "payment", id: "p1" }),
    receipt("purchase", { entity: "expense", id: "e1" }),
    receipt("later", null),
    receipt("lost", { entity: "expense", id: "deleted" }),
    receipt("orphan", { entity: "billPeriod", id: "gone_2026-12-28" }),
  ],
  records,
);
const ids = (items: typeof all) => items.map(({ receipt: { id } }) => id);

describe("receiptItems", () => {
  it("gives a bill its amount, and a payment what was paid", () => {
    const onBill = { name: "Electricity", billId: "b1", dueOn: "2026-12-28" };
    expect(all[0]?.record).toMatchObject({ ...onBill, amount: 2450_75, date: "2026-12-28" });
    expect(all[1]?.record).toMatchObject({ ...onBill, amount: 500_00, date: "2026-12-20" });
    expect(all[2]?.record).toMatchObject({ name: "Bayan Public Market", categoryId: "groceries", amount: 1284_50 });
  });

  it("counts a receipt as not linked when its record is gone", () => {
    expect(ids(all.filter(({ record }) => record === null))).toEqual(["later", "lost", "orphan"]);
  });
});

describe("filterReceipts", () => {
  it("shows one kind of record, or the ones without a record", () => {
    expect(ids(filterReceipts(all, { show: "billPeriod" }))).toEqual(["bill"]);
    expect(ids(filterReceipts(all, { show: "unlinked" }))).toEqual(["later", "lost", "orphan"]);
    expect(filterReceipts(all, {})).toHaveLength(6);
  });

  it("finds a name, a company and a shop", () => {
    expect(ids(filterReceipts(all, { search: " meralco " }))).toEqual(["bill", "payment"]);
    expect(ids(filterReceipts(all, { search: "electric", show: "payment" }))).toEqual(["payment"]);
    expect(ids(filterReceipts(all, { search: "MARKET" }))).toEqual(["purchase"]);
  });

  it.each(["1284", "1,284.5", "₱1,284.50", "₱ 1284."])("finds the amount %s", (search) => {
    expect(ids(filterReceipts(all, { search }))).toEqual(["purchase"]);
  });

  it("reads an amount from its first digit", () => {
    expect(filterReceipts(all, { search: "284" })).toEqual([]);
    expect(filterReceipts(all, { search: "₱" })).toEqual([]);
  });
});

describe("receiptMonths", () => {
  it("groups by the month in Manila, latest first", () => {
    const items = receiptItems(
      [
        receipt("november", null, "2026-11-30T15:59:00.000Z"),
        // Already 1 December in Manila.
        receipt("december", null, "2026-11-30T16:00:00.000Z"),
        receipt("christmas", null, "2026-12-25T00:00:00.000Z"),
      ],
      records,
    );
    expect(receiptMonths(items).map(({ month, items: own }) => [month, ids(own)])).toEqual([
      ["2026-12", ["december", "christmas"]],
      ["2026-11", ["november"]],
    ]);
  });
});
