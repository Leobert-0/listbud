import { addMonths, type Centavos, type LocalDate, type Month, sumCentavos } from "@listbud/domain";
import { type CategoryTotals, categoryTotals } from "./categoryTotals";
import type { LedgerEntry } from "./ledgerEntries";
import { firstDayOf, type MonthTotal, monthOf, monthsUpTo, monthTotals, sameDaysLastMonth } from "./monthTotals";

const MONTHS_IN_CHART = 6;

export type MonthReport = {
  month: Month;
  spent: Centavos;
  /** For the month that is not over yet, only the same days of the month before. Null when there is nothing. */
  earlier: MonthTotal | null;
  /** Oldest first. They stay the same while a month among them is chosen. */
  months: MonthTotal[];
  byCategory: CategoryTotals;
};

type Options = {
  month: Month;
  today: LocalDate;
  categoryIds: ReadonlySet<string>;
  /** How many months the chart shows. */
  count?: number;
};

export function monthReport(
  entries: readonly LedgerEntry[],
  { month, today, categoryIds, count = MONTHS_IN_CHART }: Options,
): MonthReport {
  const own = entries.filter(({ date }) => monthOf(date) === month);
  const latest = monthsUpTo(today, count);
  const shown = latest.includes(month) ? latest : monthsUpTo(firstDayOf(month), count);
  return {
    month,
    spent: sumCentavos(own.map(({ amount }) => amount)),
    earlier: month === monthOf(today) ? sameDaysLastMonth(entries, today) : monthBefore(entries, month),
    months: monthTotals(entries, shown),
    byCategory: categoryTotals(own, categoryIds),
  };
}

function monthBefore(entries: readonly LedgerEntry[], month: Month): MonthTotal | null {
  const before = monthOf(addMonths(firstDayOf(month), -1));
  const [total] = monthTotals(entries, [before]);
  return total && entries.some(({ date }) => monthOf(date) === before) ? total : null;
}

/** The months that can be opened, latest first: all since the first record, and at least those of the chart. */
export function reportMonths(entries: readonly LedgerEntry[], today: LocalDate, atLeast = MONTHS_IN_CHART): Month[] {
  const months = monthsUpTo(today, atLeast).reverse();
  const first = entries.map(({ date }) => date).sort()[0] ?? today;
  for (let last = months.at(-1); last && last > monthOf(first); last = months.at(-1)) {
    months.push(monthOf(addMonths(firstDayOf(last), -1)));
  }
  return months;
}
