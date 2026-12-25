import {
  addDays,
  type Bill,
  type BillPeriod,
  type BillStatus,
  type Centavos,
  type LocalDate,
  type Payment,
  sumCentavos,
} from "@listbud/domain";
import { billStatus } from "./billStatus";

/** Further away than this, Home says that nothing is due. */
export const NEXT_DUE_DAYS = 30;

export type BillSummary = {
  bill: Bill;
  period: BillPeriod;
  paidCentavos: Centavos;
  /** The day of the last payment. */
  paidOn: LocalDate | null;
  status: BillStatus;
};

type SummaryInput = {
  bills: readonly Bill[];
  periods: readonly BillPeriod[];
  payments: readonly Payment[];
  today: LocalDate;
};

const ORDER = { overdue: 0, "due-soon": 1, upcoming: 1, paid: 2 } as const satisfies Record<BillStatus, number>;

/**
 * One for every period, in the order of every bill list: overdue, then by due date, then paid.
 * An ended bill has nothing after its last day, except what somebody paid.
 */
export function billSummaries({ bills, periods, payments, today }: SummaryInput): BillSummary[] {
  const billById = new Map(bills.map((bill) => [bill.id, bill]));
  const summaries = periods.flatMap((period) => {
    const bill = billById.get(period.billId);
    if (!bill) return [];
    const own = payments.filter((payment) => payment.billPeriodId === period.id && payment.deletedAt === null);
    const { lastDueOn } = bill.recurrence;
    if (lastDueOn !== null && period.dueOn > lastDueOn && own.length === 0) return [];
    const paidCentavos = sumCentavos(own.map(({ amountCentavos }) => amountCentavos));
    const paidOn = own.map((payment) => payment.paidOn).sort();
    return [
      {
        bill,
        period,
        paidCentavos,
        paidOn: paidOn.at(-1) ?? null,
        status: billStatus({ dueOn: period.dueOn, amountCentavos: period.amountCentavos, paidCentavos, today }),
      },
    ];
  });
  return summaries.sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.period.dueOn.localeCompare(b.period.dueOn));
}

/** The period that a bill opens with: the oldest unpaid one, or the latest when everything is paid. */
export function currentSummary(ofOneBill: readonly BillSummary[]): BillSummary | undefined {
  const byDate = ofOneBill.toSorted((a, b) => a.period.dueOn.localeCompare(b.period.dueOn));
  return byDate.find(({ status }) => status !== "paid") ?? byDate.at(-1);
}

export type NextDue =
  | { kind: "bill"; summary: BillSummary; moreOverdue: number }
  /** Nothing in the next 30 days. */
  | { kind: "later"; dueOn: LocalDate }
  | { kind: "none" };

/** An overdue bill always comes first, the oldest before the others. Then the one that is due soonest. */
export function nextDue(summaries: readonly BillSummary[], today: LocalDate): NextDue {
  const unpaid = summaries
    .filter(({ status }) => status !== "paid")
    .sort((a, b) => a.period.dueOn.localeCompare(b.period.dueOn));
  const [first] = unpaid;
  if (!first) return { kind: "none" };
  if (first.period.dueOn > addDays(today, NEXT_DUE_DAYS)) return { kind: "later", dueOn: first.period.dueOn };
  const overdue = unpaid.filter(({ status }) => status === "overdue").length;
  return { kind: "bill", summary: first, moreOverdue: Math.max(0, overdue - 1) };
}
