import type { ExpenseFilter } from "@listbud/data";
import type { Expense } from "@listbud/domain";
import { expenseDays } from "@listbud/ledger";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/providers/DataProvider";
import { queryKeys, unwrap } from "./queries";
import { useWithUndo } from "./useChange";

export function useExpenseDays(filter: ExpenseFilter) {
  const { expenses } = useRepositories();
  return useQuery({
    queryKey: queryKeys.expenses.list(filter),
    queryFn: async () => expenseDays(unwrap(await expenses.list(filter))),
    // The list must not flash for every letter of a search.
    placeholderData: keepPreviousData,
  });
}

/** One expense with its receipts, the first photo first. */
export function useExpenseDetail(id: string) {
  const { expenses, receipts } = useRepositories();
  return useQuery({
    queryKey: queryKeys.expenses.one(id),
    queryFn: async () => {
      const [expense, photos] = await Promise.all([
        expenses.get(id),
        receipts.list({ linkedTo: { entity: "expense", id } }),
      ]);
      return { expense: unwrap(expense), receipts: unwrap(photos).toReversed() };
    },
  });
}

export function useRemoveExpense() {
  const { t } = useTranslation("expenses");
  const { expenses } = useRepositories();
  const { run } = useWithUndo(queryKeys.expenses.all);
  return (expense: Expense) =>
    run(
      t("done.deleted"),
      () => expenses.remove(expense.id),
      () => expenses.save(expense),
    );
}
