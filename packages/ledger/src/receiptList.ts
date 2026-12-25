import {
  type Bill,
  type BillPeriod,
  type Centavos,
  type Expense,
  formatPesos,
  type LocalDate,
  type Month,
  type Payment,
  type Receipt,
  type ReceiptLink,
  todayInManila,
} from "@listbud/domain";
import { monthOf } from "./monthTotals";

/** The record that a receipt belongs to. */
export type ReceiptRecord = RecordFacts & (OnBill | { entity: "expense"; expenseId: string });
type OnBill = { entity: "billPeriod" | "payment"; billId: string; dueOn: LocalDate };
type RecordFacts = {
  /** The bill or the shop. Empty for an expense without a shop, which shows its category. */
  name: string;
  /** The company of a bill, because people search for that too. */
  provider: string | null;
  categoryId: string;
  /** Null for a bill whose amount is not known yet. */
  amount: Centavos | null;
  /** The due date, the day of the payment, or the day of the purchase. */
  date: LocalDate;
};

export type ReceiptItem = {
  receipt: Receipt;
  takenOn: LocalDate;
  /** Null when it is not linked, and also when its record is gone, so that no photo is ever out of reach. */
  record: ReceiptRecord | null;
};

type Records = {
  bills: readonly Bill[];
  periods: readonly BillPeriod[];
  payments: readonly Payment[];
  expenses: readonly Expense[];
};

/** Every receipt with its record, in the same order. */
export function receiptItems(receipts: readonly Receipt[], records: Records): ReceiptItem[] {
  const recordOf = recordFinder(records);
  return receipts.map((receipt) => ({
    receipt,
    takenOn: todayInManila(new Date(receipt.capturedAt)),
    record: receipt.linkedTo && recordOf(receipt.linkedTo),
  }));
}

function recordFinder({ bills, periods, payments, expenses }: Records) {
  const billById = new Map(bills.map((bill) => [bill.id, bill]));
  const periodById = new Map(periods.map((period) => [period.id, period]));
  const paymentById = new Map(payments.map((payment) => [payment.id, payment]));
  const expenseById = new Map(expenses.map((expense) => [expense.id, expense]));

  const ofBill = (periodId: string, payment?: Payment): ReceiptRecord | null => {
    const period = periodById.get(periodId);
    const bill = period && billById.get(period.billId);
    if (!bill) return null;
    const { id: billId, name, provider, categoryId } = bill;
    const { dueOn, amountCentavos } = period;
    const facts = payment
      ? { entity: "payment" as const, amount: payment.amountCentavos, date: payment.paidOn }
      : { entity: "billPeriod" as const, amount: amountCentavos, date: dueOn };
    return { ...facts, name, provider, categoryId, billId, dueOn };
  };

  return ({ entity, id }: ReceiptLink): ReceiptRecord | null => {
    if (entity === "billPeriod") return ofBill(id);
    if (entity === "payment") {
      const payment = paymentById.get(id);
      return payment ? ofBill(payment.billPeriodId, payment) : null;
    }
    const expense = expenseById.get(id);
    if (!expense) return null;
    const { merchant, categoryId, amountCentavos, spentOn } = expense;
    return { entity, expenseId: id, name: merchant, provider: null, categoryId, amount: amountCentavos, date: spentOn };
  };
}

export type ReceiptFilter = {
  /** One kind of record, or the receipts without one. Everything when it is left out. */
  show?: ReceiptLink["entity"] | "unlinked" | undefined;
  /** A name, a company, or an amount the way people type it: 1284, 1,284.50 or ₱1,284.50. */
  search?: string | undefined;
};

export function filterReceipts(items: readonly ReceiptItem[], { show, search = "" }: ReceiptFilter): ReceiptItem[] {
  const words = search.trim().toLowerCase();
  const digits = plainAmount(words);
  const isAmount = /^\d+(\.\d{0,2})?$/.test(digits);
  return items.filter(({ record }) => {
    if (show && (record?.entity ?? "unlinked") !== show) return false;
    if (!words) return true;
    if (!record) return false;
    if (`${record.name}\n${record.provider ?? ""}`.toLowerCase().includes(words)) return true;
    return isAmount && record.amount !== null && plainAmount(formatPesos(record.amount)).startsWith(digits);
  });
}

const plainAmount = (text: string) => text.replace(/[₱,\s]/g, "");

export type ReceiptMonth = { month: Month; items: ReceiptItem[] };

/** Groups receipts by the month of the photo, latest first, and keeps their order inside a month. */
export function receiptMonths(items: readonly ReceiptItem[]): ReceiptMonth[] {
  const byMonth = new Map<Month, ReceiptItem[]>();
  for (const item of items) {
    const month = monthOf(item.takenOn);
    byMonth.set(month, [...(byMonth.get(month) ?? []), item]);
  }
  return [...byMonth].map(([month, own]) => ({ month, items: own })).sort((a, b) => b.month.localeCompare(a.month));
}
