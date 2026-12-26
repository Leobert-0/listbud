import type { PlannedReminder } from "@listbud/device";
import { formatPesos, type Reminder } from "@listbud/domain";
import type { TFunction } from "@listbud/i18n";
import { type BillSummary, balance } from "@listbud/ledger";

/** Android lets a sleeping phone show one notification in about 9 minutes, and all reminders have the same time. */
const MOST_ALONE = 2;

type Words = TFunction<["reminders", "home", "bills"]>;
type Known = { reminder: Reminder; summary: BillSummary };

type Input = {
  reminders: readonly Reminder[];
  /** Every bill that a reminder is about. */
  unpaid: readonly BillSummary[];
  hideAmounts: boolean;
  t: Words;
};

/** What the phone will show. More than two bills that are due on one day share a notification. */
export function reminderNotifications({ reminders, unpaid, hideAmounts, t }: Input): PlannedReminder[] {
  const summaryOf = new Map(unpaid.map((summary) => [summary.period.id, summary]));
  const groups = new Map<string, Known[]>();
  for (const reminder of reminders) {
    const summary = summaryOf.get(reminder.billPeriodId);
    if (!summary) continue;
    // The same moment and the same number of days before: they are due on the same day.
    const key = `${reminder.fireAt} ${reminder.daysBefore}`;
    groups.set(key, [...(groups.get(key) ?? []), { reminder, summary }]);
  }
  return [...groups.values()].flatMap((group) =>
    group.length > MOST_ALONE ? aboutSeveral(group, t) : group.map((one) => aboutOne(one, hideAmounts, t)),
  );
}

function aboutOne({ reminder, summary }: Known, hideAmounts: boolean, t: Words): PlannedReminder {
  const { fireAt, daysBefore, ...rest } = reminder;
  const { name } = summary.bill;
  const title = () => {
    if (daysBefore === 0) return t("home:next.today", { name });
    if (daysBefore === 1) return t("home:next.tomorrow", { name });
    return t("home:next.ahead", { name, count: daysBefore });
  };
  const body = () => {
    const left = balance(summary.period.amountCentavos, summary.paidCentavos);
    if (left === null) return t("notification.noAmount");
    if (hideAmounts) return t("notification.hidden");
    const amount = formatPesos(left);
    return summary.paidCentavos > 0 ? t("bills:amount.left", { amount }) : amount;
  };
  return { ...rest, daysBefore, fireAt: new Date(fireAt), title: title(), body: body() };
}

function aboutSeveral(group: readonly Known[], t: Words): PlannedReminder[] {
  const [first] = group;
  if (!first) return [];
  const { id, daysBefore, fireAt } = first.reminder;
  const bills = group.length;
  const title = () => {
    if (daysBefore === 0) return t("notification.today", { bills });
    if (daysBefore === 1) return t("notification.tomorrow", { bills });
    return t("notification.ahead", { bills, days: daysBefore });
  };
  const body = group.map(({ summary }) => summary.bill.name).join(", ");
  return [{ id, billPeriodId: null, daysBefore, fireAt: new Date(fireAt), title: title(), body }];
}
