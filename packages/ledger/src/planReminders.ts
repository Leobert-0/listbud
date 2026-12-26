import {
  addDays,
  type ClockTime,
  daysBetween,
  type LocalDate,
  momentInManila,
  type ReminderInput,
} from "@listbud/domain";
import type { BillSummary } from "./billSummary";
import { DEFAULT_REMINDER_TIME, MAX_SCHEDULED_REMINDERS } from "./constants";

type PlanInput = {
  /** From billSummaries(), which leaves out what an ended or deleted bill does not need any more. */
  summaries: readonly BillSummary[];
  now: Date;
  timeOfDay?: ClockTime;
};

/**
 * Every reminder that is still to come, soonest first. A bill that is paid gets none, and one with a part paid or
 * without an amount does. The plan replaces the one before it, so nobody has to find out what changed.
 */
export function planReminders({ summaries, now, timeOfDay = DEFAULT_REMINDER_TIME }: PlanInput): ReminderInput[] {
  const nowAt = now.toISOString();
  return summaries
    .filter(({ status }) => status !== "paid")
    .flatMap(({ bill, period }) =>
      [...new Set(bill.reminderDays)].map((daysBefore) => ({
        billPeriodId: period.id,
        daysBefore,
        fireAt: momentInManila(addDays(period.dueOn, -daysBefore), timeOfDay),
      })),
    )
    .filter(({ fireAt }) => fireAt > nowAt)
    .sort((a, b) => a.fireAt.localeCompare(b.fireAt) || a.daysBefore - b.daysBefore) // at the same time: due first
    .slice(0, MAX_SCHEDULED_REMINDERS);
}

/** The unpaid bills that have a reminder on this day, at whatever time. For a screen that takes the place of a notification. */
export function remindersOn(summaries: readonly BillSummary[], today: LocalDate): BillSummary[] {
  return summaries.filter(
    ({ bill, period, status }) => status !== "paid" && bill.reminderDays.includes(daysBetween(today, period.dueOn)),
  );
}
