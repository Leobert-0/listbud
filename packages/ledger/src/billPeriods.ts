import { addDays, type Bill, type BillPeriod, type LocalDate } from "@listbud/domain";
import { PERIODS_AHEAD_DAYS } from "./constants";
import { billPeriodId, dueDatesUntil } from "./recurrence";

/** What the engine decides. The repository fills in the rest. */
export type PlannedPeriod = Pick<BillPeriod, "id" | "billId" | "dueOn" | "amountCentavos" | "usage">;

const plan = ({ id, billId, dueOn, amountCentavos, usage }: PlannedPeriod): PlannedPeriod => ({
  id,
  billId,
  dueOn,
  amountCentavos,
  usage,
});

const newPeriod = ({ id: billId, defaultAmountCentavos }: Bill, dueOn: LocalDate): PlannedPeriod => ({
  id: billPeriodId(billId, dueOn),
  billId,
  dueOn,
  amountCentavos: defaultAmountCentavos,
  usage: null,
});

/**
 * The periods up to 60 days ahead that do not exist yet. `latestDueOn` is the last one that was ever made, deleted
 * ones included. Nothing is made before it: a gap there is a date that an earlier edit left behind.
 */
export function ensureBillPeriods(bill: Bill, latestDueOn: LocalDate | null, today: LocalDate): PlannedPeriod[] {
  return dueDatesUntil(bill.recurrence, addDays(today, PERIODS_AHEAD_DAYS))
    .filter((dueOn) => latestDueOn === null || dueOn > latestDueOn)
    .map((dueOn) => newPeriod(bill, dueOn));
}

type EditInput = {
  before: Bill;
  after: Bill;
  /** All periods of the bill, deleted ones included. */
  periods: readonly BillPeriod[];
  /** The periods with a payment, also with a part of one. */
  paidPeriodIds: ReadonlySet<string>;
  today: LocalDate;
};
export type EditPlan = {
  /** New, changed or brought back. */
  save: PlannedPeriod[];
  /** Save these as they are here, then delete them. */
  remove: PlannedPeriod[];
};

/**
 * Editing a bill changes the future only: paid, part-paid and past periods stay as they are. An unpaid period after
 * today follows the new rule, but an amount that somebody typed for it is kept, and comes back with its date.
 */
export function replanBillPeriods({ before, after, periods, paidPeriodIds, today }: EditInput): EditPlan {
  const isOpen = ({ id, dueOn }: BillPeriod) => dueOn > today && !paidPeriodIds.has(id);
  const isHistory = (period: BillPeriod) => period.deletedAt === null && !isOpen(period);
  const ahead = addDays(today, PERIODS_AHEAD_DAYS);
  // Another phone may already have made periods further ahead.
  const until = [ahead, ...periods.map(({ dueOn }) => dueOn)].sort().at(-1) ?? ahead;
  const dates = dueDatesUntil(after.recurrence, until);
  // Without any history the bill starts again as a new one, so its first date may be in the past.
  const planned = new Set(periods.some(isHistory) ? dates.filter((dueOn) => dueOn > today) : dates);

  /** Null when the amount only came from the bill. A deleted period already has it that way. */
  const typedAmount = ({ amountCentavos, usage, deletedAt }: BillPeriod) =>
    deletedAt === null && usage === null && amountCentavos === before.defaultAmountCentavos ? null : amountCentavos;

  const save: PlannedPeriod[] = [];
  const remove: PlannedPeriod[] = [];
  for (const period of periods) {
    const isPlanned = planned.delete(period.dueOn);
    if (isHistory(period)) continue;
    const typed = typedAmount(period);
    if (isPlanned) {
      const amountCentavos = typed ?? after.defaultAmountCentavos;
      const isSame = period.deletedAt === null && period.amountCentavos === amountCentavos;
      if (!isSame) save.push(plan({ ...period, amountCentavos }));
    } else if (period.deletedAt === null) {
      remove.push(plan({ ...period, amountCentavos: typed }));
    }
  }
  return { save: [...save, ...[...planned].map((dueOn) => newPeriod(after, dueOn))], remove };
}
