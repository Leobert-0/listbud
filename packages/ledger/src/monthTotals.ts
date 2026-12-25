import { addDays, addMonths, type Centavos, type LocalDate, type Month, sumCentavos } from "@listbud/domain";
import type { LedgerEntry } from "./ledgerEntries";

export const monthOf = (date: LocalDate): Month => date.slice(0, 7);
export const firstDayOf = (month: Month): LocalDate => `${month}-01`;
export const lastDayOf = (month: Month): LocalDate => addDays(addMonths(firstDayOf(month), 1), -1);

/** The month of this day and the ones before it, oldest first. */
export function monthsUpTo(today: LocalDate, count: number): Month[] {
  const first = firstDayOf(monthOf(today));
  return Array.from({ length: count }, (_, index) => monthOf(addMonths(first, index - count + 1)));
}

export type MonthTotal = { month: Month; amount: Centavos };

/** A month without records is there with 0. */
export function monthTotals(entries: readonly LedgerEntry[], months: readonly Month[]): MonthTotal[] {
  return months.map((month) => ({
    month,
    amount: sumCentavos(entries.filter(({ date }) => monthOf(date) === month).map(({ amount }) => amount)),
  }));
}

/**
 * What was spent from the 1st to the same day of the month before: 1 to 25 November on 25 December.
 * A shorter month ends on its last day. Null when those days have no records, because then there is nothing to compare.
 */
export function sameDaysLastMonth(entries: readonly LedgerEntry[], today: LocalDate): MonthTotal | null {
  const to = addMonths(today, -1);
  const from = firstDayOf(monthOf(to));
  const earlier = entries.filter(({ date }) => date >= from && date <= to);
  if (earlier.length === 0) return null;
  return { month: monthOf(to), amount: sumCentavos(earlier.map(({ amount }) => amount)) };
}
