import type { Centavos, PaymentMethod } from "@listbud/domain";
import { billIdOf, type LedgerEntry, type LedgerInput, ledgerEntries } from "./ledgerEntries";

export type ExportRow = Omit<LedgerEntry, "id"> & {
  /** The bill or the shop. */
  name: string;
  method: PaymentMethod;
  /** The ID of a member. */
  paidBy: string | null;
  reference: string;
  note: string;
};

/** The ledger entries with their details, oldest first. The amounts add up to the totals of the app. */
export function exportRows(input: LedgerInput): ExportRow[] {
  const nameOf = new Map(input.bills.map(({ id, name }) => [id, name]));
  const payments = new Map(input.payments.map((payment) => [payment.id, payment]));
  const expenses = new Map(input.expenses.map((expense) => [expense.id, expense]));
  return ledgerEntries(input)
    .flatMap(({ id, ...entry }): ExportRow[] => {
      const payment = entry.source === "payment" ? payments.get(id) : undefined;
      if (payment) {
        const { method, paidBy, note, reference, billPeriodId } = payment;
        const name = nameOf.get(billIdOf(billPeriodId)) ?? "";
        return [{ ...entry, name, method, paidBy, reference: reference ?? "", note }];
      }
      const expense = expenses.get(id);
      if (!expense) return [];
      const { merchant, method, paidBy, note } = expense;
      return [{ ...entry, name: merchant, method, paidBy, reference: "", note }];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** "2450.75", which every spreadsheet reads as a number. Built from whole numbers, so nothing is rounded. */
export function decimalPesos(amount: Centavos): string {
  return `${Math.floor(amount / 100)}.${String(amount % 100).padStart(2, "0")}`;
}

/** Without it, Excel shows ñ and ₱ as other signs. */
const BYTE_ORDER_MARK = "\uFEFF";

/** A spreadsheet would run text that starts like this as a formula. */
const isFormula = (text: string) => /^[=+\-@\t\r]/.test(text);

function cell(text: string): string {
  const safe = isFormula(text) ? `'${text}` : text;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(rows: readonly (readonly string[])[]): string {
  return BYTE_ORDER_MARK + rows.map((row) => `${row.map(cell).join(",")}\r\n`).join("");
}
