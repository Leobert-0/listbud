import type { Bill, BillPeriod } from "@listbud/domain";

export const byName = (a: Bill, b: Bill): number => a.name.localeCompare(b.name);
export const byDueDate = (a: BillPeriod, b: BillPeriod): number =>
  a.dueOn.localeCompare(b.dueOn) || a.id.localeCompare(b.id);
