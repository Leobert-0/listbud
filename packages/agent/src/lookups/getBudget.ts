import type { Centavos, Month } from "@listbud/domain";
import { budgetUse, firstDayOf, lastDayOf, ledgerEntries } from "@listbud/ledger";
import type { AskRecords } from "../records";
import type { LookupArgs, RecordRef } from "../schemas";

export type BudgetRow = {
  /** Null for the budget of all spending together. */
  category: { id: string; name: string } | null;
  limitCentavos: Centavos;
  spentCentavos: Centavos;
  /** Zero when more was spent than planned. */
  leftCentavos: Centavos;
  overCentavos: Centavos;
};
export type BudgetFound = {
  name: "get_budget";
  month: Month;
  /** The one for all spending first, then the ones that are used up the most. */
  budgets: BudgetRow[];
  records: RecordRef[];
};

export function getBudget(
  { month }: LookupArgs<"get_budget">,
  { payments, expenses, bills, budgets, categories }: AskRecords,
): BudgetFound {
  const nameOf = new Map(categories.map(({ id, name }) => [id, name]));
  const entries = ledgerEntries({ payments, expenses, bills, from: firstDayOf(month), to: lastDayOf(month) });
  const uses = budgetUse(budgets, entries, { month, categoryIds: new Set(nameOf.keys()) });
  return {
    name: "get_budget",
    month,
    budgets: uses.flatMap(({ budget: { categoryId, amountCentavos }, spent, left, over }) => {
      const name = categoryId === null ? null : nameOf.get(categoryId);
      if (name === undefined) return []; // its category was deleted
      return [
        {
          category: categoryId !== null && name !== null ? { id: categoryId, name } : null,
          limitCentavos: amountCentavos,
          spentCentavos: spent,
          leftCentavos: left,
          overCentavos: over,
        },
      ];
    }),
    records: [], // a budget is a screen of its own, not a row that opens
  };
}
