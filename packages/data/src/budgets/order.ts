import type { Budget } from "@listbud/domain";

export const oldestMonthFirst = (a: Budget, b: Budget): number =>
  a.fromMonth.localeCompare(b.fromMonth) || a.id.localeCompare(b.id);
