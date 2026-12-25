import type { Budget, Centavos, Month, Result } from "@listbud/domain";
import { ok } from "@listbud/domain";
import { budgetChange } from "@listbud/ledger";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/providers/DataProvider";
import { queryKeys } from "./queries";
import { useWithUndo } from "./useChange";

type Change = { categoryId: string | null; month: Month; amountCentavos: Centavos };

/** Each is done at once and offers Undo. `budgets` are all of the household. */
export function useBudgetActions(budgets: readonly Budget[]) {
  const { t } = useTranslation("budgets");
  const repository = useRepositories().budgets;
  const { run } = useWithUndo(queryKeys.ledger.all);

  /** One after the other. The first failure stops it. */
  const each = async (list: readonly Budget[], work: (budget: Budget) => Promise<Result<unknown>>) => {
    for (const budget of list) {
      const result = await work(budget);
      if (!result.ok) return result;
    }
    return ok(undefined);
  };

  return {
    save: (change: Change) => {
      const input = budgetChange(budgets, change);
      const before = budgets.find(({ id }) => id === input.id);
      let savedId = input.id ?? "";
      return run(
        t("done.saved"),
        async () => {
          const saved = await repository.save(input);
          if (saved.ok) savedId = saved.data.id;
          return saved;
        },
        () => (before ? repository.save(before) : repository.remove(savedId)),
      );
    },
    /** Of every month. If only the latest went, the limit before it would come back. */
    remove: (categoryId: string | null) => {
      const own = budgets.filter((budget) => budget.categoryId === categoryId);
      return run(
        t("done.removed"),
        () => each(own, ({ id }) => repository.remove(id)),
        () => each(own, repository.save),
      );
    },
  };
}
