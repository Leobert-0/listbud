import type { ExpenseFilter } from "@listbud/data";
import { addDays, type Expense, type ExpenseInput, type LocalDate } from "@listbud/domain";
import { expenseDays, mostUsedFirst } from "@listbud/ledger";
import { toast } from "@listbud/ui";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/providers/DataProvider";
import { queryKeys, unwrap, useFormCategories } from "./queries";
import { type PhotoChanges, useApplyPhotos } from "./receiptQueries";
import { useRefresh, useWithUndo } from "./useChange";

/** Long enough to know a habit, short enough to follow a new one. */
const HABIT_DAYS = 90;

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

/** What the form starts with, from the latest expenses. Undefined while loading. */
export function useExpenseHabits(today: LocalDate, chosenId?: string) {
  const { expenses } = useRepositories();
  const categories = useFormCategories("expense", chosenId);
  const latest = useQuery({
    queryKey: queryKeys.expenses.habits(today),
    queryFn: async () => unwrap(await expenses.list({ from: addDays(today, -HABIT_DAYS) })),
  });
  if (!categories || latest.isPending) return undefined;
  // The form works without habits, so a failure here must not stop anybody.
  const records = latest.data ?? [];
  return { categories: mostUsedFirst(categories, records), lastMethod: records[0]?.method ?? "cash" };
}

type SaveOptions = {
  /** The expense before the change, or null for a new one. */
  original: Expense | null;
  /** The `updatedAt` that the form started from. */
  basedOn?: string | undefined;
  photos: PhotoChanges;
  /** Left out where the form stays on the screen and says itself that it was saved. */
  onAddAnother?: () => void;
};

export function useSaveExpense({ original, basedOn, photos, onAddAnother }: SaveOptions) {
  const { t } = useTranslation("expenses");
  const { expenses } = useRepositories();
  const refresh = useRefresh(queryKeys.expenses.all);
  const applyPhotos = useApplyPhotos();
  const { offerUndo } = useWithUndo(queryKeys.expenses.all);
  return useMutation({
    // Both can be done again after a failure, because the IDs stay the same.
    mutationFn: async (input: ExpenseInput) => {
      const expense = unwrap(await expenses.save(input, { basedOn }));
      unwrap(await applyPhotos(photos, { entity: "expense", id: expense.id }));
      return expense;
    },
    onSuccess: async () => {
      await refresh({ whenShown: original !== null || onAddAnother !== undefined });
      if (original) {
        offerUndo(t("done.saved"), async () => {
          const saved = await expenses.save(original);
          if (!saved.ok) return saved;
          const { added, removed } = photos;
          return applyPhotos({ added: removed, removed: added }, { entity: "expense", id: original.id });
        });
      } else if (onAddAnother)
        toast(t("done.saved"), { action: { label: t("done.addAnother"), onClick: onAddAnother } });
    },
  });
}
