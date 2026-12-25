import {
  type Bill,
  type BillPeriod,
  type Centavos,
  type LocalDate,
  type Month,
  sumCentavos,
  type Usage,
} from "@listbud/domain";
import { knownCategory } from "./categoryTotals";
import type { LedgerEntry } from "./ledgerEntries";
import { firstDayOf, type MonthTotal, monthOf, monthsUpTo, monthTotals } from "./monthTotals";

export type CategoryReport = {
  spent: Centavos;
  /** Oldest first, and the chosen month last. */
  months: MonthTotal[];
  /** Of the chosen month, latest first. They add up to `spent`. */
  entries: LedgerEntry[];
};

type Options = { categoryId: string; month: Month; count: number; categoryIds: ReadonlySet<string> };

export function categoryReport(
  entries: readonly LedgerEntry[],
  { categoryId, month, count, categoryIds }: Options,
): CategoryReport {
  const own = entries.filter((entry) => knownCategory(entry.categoryId, categoryIds) === categoryId);
  const ofMonth = own.filter(({ date }) => monthOf(date) === month);
  return {
    spent: sumCentavos(ofMonth.map(({ amount }) => amount)),
    months: monthTotals(own, monthsUpTo(firstDayOf(month), count)),
    entries: ofMonth.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)),
  };
}

export type MonthUsage = {
  month: Month;
  quantity: number;
  /** To the centavo. Null when no bill of the month has both an amount and a usage. */
  perUnit: Centavos | null;
};
type UsageOptions = {
  bills: readonly Bill[];
  periods: readonly BillPeriod[];
  categoryId: string;
  unit: Usage["unit"];
  months: readonly Month[];
};

/** What was used, by the month in which the bill is due. A month without a usage is left out. */
export function usageByMonth({ bills, periods, categoryId, unit, months }: UsageOptions): MonthUsage[] {
  const billIds = new Set(bills.filter((bill) => bill.categoryId === categoryId).map(({ id }) => id));
  const used = periods.flatMap(({ billId, dueOn, amountCentavos, usage }) =>
    billIds.has(billId) && usage?.unit === unit ? [{ dueOn, amountCentavos, quantity: usage.quantity }] : [],
  );
  return months.flatMap((month) => {
    const own = used.filter(({ dueOn }: { dueOn: LocalDate }) => monthOf(dueOn) === month);
    if (own.length === 0) return [];
    const priced = own.filter(({ amountCentavos }) => amountCentavos !== null);
    const pricedQuantity = addUp(priced);
    const cost = sumCentavos(priced.map(({ amountCentavos }) => amountCentavos ?? 0));
    return [{ month, quantity: addUp(own), perUnit: pricedQuantity > 0 ? Math.round(cost / pricedQuantity) : null }];
  });
}

/** Meters are read to three decimals at most, and 0.1 + 0.2 must stay 0.3. */
const addUp = (rows: readonly { quantity: number }[]) =>
  Math.round(rows.reduce((sum, { quantity }) => sum + quantity, 0) * 1000) / 1000;
