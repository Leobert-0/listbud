import { addDays, addMonths, type LocalDate, type Recurrence } from "@listbud/domain";

const MONTHS_PER_STEP = { monthly: 1, quarterly: 3, yearly: 12 } as const;

/** Always counts from the first due date, so 31 Jan gives 28 Feb and then 31 Mar, not 28 Mar. */
function dueDateAt({ frequency, firstDueOn }: Recurrence, index: number): LocalDate {
  if (frequency === "once") return firstDueOn;
  if (frequency === "weekly") return addDays(firstDueOn, index * 7);
  return addMonths(firstDueOn, index * MONTHS_PER_STEP[frequency]);
}

export function dueDatesUntil(recurrence: Recurrence, until: LocalDate): LocalDate[] {
  const end = recurrence.lastDueOn !== null && recurrence.lastDueOn < until ? recurrence.lastDueOn : until;
  const dates: LocalDate[] = [];
  for (let index = 0; ; index += 1) {
    const date = dueDateAt(recurrence, index);
    if (date > end) return dates;
    dates.push(date);
    if (recurrence.frequency === "once") return dates;
  }
}

/** Two offline phones must create the same row for the same bill and month, so the ID is derived. */
export function billPeriodId(billId: string, dueOn: LocalDate): string {
  return `${billId}_${dueOn}`;
}
