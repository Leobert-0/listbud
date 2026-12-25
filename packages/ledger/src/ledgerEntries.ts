import type { Bill, Centavos, Expense, LocalDate, Payment } from "@listbud/domain";

export type LedgerEntry = {
  /** Of the payment or the expense. */
  id: string;
  date: LocalDate;
  categoryId: string;
  amount: Centavos;
  source: "payment" | "expense";
};

export type LedgerInput = {
  payments: readonly Payment[];
  expenses: readonly Expense[];
  /** A payment takes the category of its bill. */
  bills: readonly Bill[];
  /** Both ends are included. */
  from: LocalDate;
  to: LocalDate;
};

const DATE_LENGTH = "_2026-12-28".length;
/** The reverse of billPeriodId(). */
export const billIdOf = (billPeriodId: string): string => billPeriodId.slice(0, -DATE_LENGTH);

/** Money that left the household. Every total in the app is a sum over this list. */
export function ledgerEntries({ payments, expenses, bills, from, to }: LedgerInput): LedgerEntry[] {
  const categoryOf = new Map(bills.map((bill) => [bill.id, bill.categoryId]));
  const entries: LedgerEntry[] = [
    ...payments
      .filter(({ deletedAt }) => deletedAt === null)
      .map(({ id, paidOn, billPeriodId, amountCentavos }) => ({
        id,
        date: paidOn,
        categoryId: categoryOf.get(billIdOf(billPeriodId)) ?? "other",
        amount: amountCentavos,
        source: "payment" as const,
      })),
    ...expenses
      .filter(({ deletedAt }) => deletedAt === null)
      .map(({ id, spentOn, categoryId, amountCentavos }) => ({
        id,
        date: spentOn,
        categoryId,
        amount: amountCentavos,
        source: "expense" as const,
      })),
  ];
  return entries.filter(({ date }) => date >= from && date <= to);
}
