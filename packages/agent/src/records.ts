import type { Bill, BillPeriod, Budget, CategoryKind, Expense, LocalDate, Payment, Receipt } from "@listbud/domain";

/** With the name that the household sees, in its language or its own words. */
export type AskCategory = { id: string; kind: CategoryKind; name: string };

/** Everything Ask can look at. It is read before a question is answered, and Ask cannot change it. */
export type AskRecords = {
  today: LocalDate;
  bills: readonly Bill[];
  periods: readonly BillPeriod[];
  payments: readonly Payment[];
  expenses: readonly Expense[];
  budgets: readonly Budget[];
  receipts: readonly Receipt[];
  categories: readonly AskCategory[];
};
