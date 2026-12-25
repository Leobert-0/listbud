import { type Centavos, type LocalDate, type Month, sumCentavos } from "@listbud/domain";
import { balance } from "./balance";
import type { BillSummary } from "./billSummary";
import { monthOf } from "./monthTotals";

export type BillMonth = { month: Month; summaries: BillSummary[] };

/**
 * Groups summaries by the month they are due, and keeps their order inside a month.
 * Earlier months that still have an unpaid bill come first, then this month and the ones after it,
 * then the earlier months that are finished, latest first.
 */
export function billMonths(summaries: readonly BillSummary[], today: LocalDate): BillMonth[] {
  const byMonth = new Map<Month, BillSummary[]>();
  for (const summary of summaries) {
    const month = monthOf(summary.period.dueOn);
    byMonth.set(month, [...(byMonth.get(month) ?? []), summary]);
  }
  const months = [...byMonth]
    .map(([month, own]) => ({ month, summaries: own }))
    .sort((a, b) => a.month.localeCompare(b.month));
  const isFinished = ({ month, summaries: own }: BillMonth) =>
    month < monthOf(today) && own.every(({ status }) => status === "paid");
  return [...months.filter((group) => !isFinished(group)), ...months.filter(isFinished).reverse()];
}

export type StillToPay = {
  amount: Centavos;
  /** Unpaid bills that have no amount yet, so the amount above leaves them out. */
  withoutAmount: number;
};

/** What is left of every bill due up to the end of this month, with the overdue ones of earlier months. */
export function stillToPay(summaries: readonly BillSummary[], today: LocalDate): StillToPay {
  const unpaid = summaries.filter(({ period, status }) => status !== "paid" && monthOf(period.dueOn) <= monthOf(today));
  return {
    amount: sumCentavos(unpaid.map(({ period, paidCentavos }) => balance(period.amountCentavos, paidCentavos) ?? 0)),
    withoutAmount: unpaid.filter(({ period }) => period.amountCentavos === null).length,
  };
}
