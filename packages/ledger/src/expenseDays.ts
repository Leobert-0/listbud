import { type Centavos, type Expense, type LocalDate, sumCentavos } from "@listbud/domain";

export type ExpenseDay = { date: LocalDate; total: Centavos; expenses: Expense[] };

/** Groups expenses by the day they were spent, latest first, and keeps their order inside a day. */
export function expenseDays(expenses: readonly Expense[]): ExpenseDay[] {
  const byDay = new Map<LocalDate, Expense[]>();
  for (const expense of expenses) byDay.set(expense.spentOn, [...(byDay.get(expense.spentOn) ?? []), expense]);
  return [...byDay]
    .map(([date, own]) => ({ date, total: sumCentavos(own.map((expense) => expense.amountCentavos)), expenses: own }))
    .sort((a, b) => b.date.localeCompare(a.date));
}
