import type { Expense } from "@listbud/domain";
import { isInRange, newestFirst } from "../dateRange";
import type { ExpenseFilter } from "../repositories";

export function filterExpenses(expenses: readonly Expense[], filter: ExpenseFilter): Expense[] {
  const search = filter.search?.trim().toLowerCase() ?? "";
  return expenses
    .filter(
      ({ spentOn, categoryId, merchant, note }) =>
        isInRange(spentOn, filter) &&
        (filter.categoryId ?? categoryId) === categoryId &&
        `${merchant}\n${note}`.toLowerCase().includes(search),
    )
    .sort(newestFirst(({ spentOn }) => spentOn));
}
