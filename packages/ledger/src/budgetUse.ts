import { type Budget, type BudgetInput, type Centavos, type Month, sumCentavos } from "@listbud/domain";
import { knownCategory } from "./categoryTotals";
import type { LedgerEntry } from "./ledgerEntries";
import { monthOf } from "./monthTotals";

const NEAR_PERCENT = 80;

export type BudgetUse = {
  budget: Budget;
  spent: Centavos;
  /** Zero when more was spent than planned. */
  left: Centavos;
  /** Zero until then. */
  over: Centavos;
  state: "normal" | "near" | "over";
};

/** The budgets that apply in a month: each holds until a later one for the same category replaces it. */
export function budgetsOf(budgets: readonly Budget[], month: Month): Budget[] {
  const latest = new Map<string | null, Budget>();
  const inOrder = budgets
    .filter(({ deletedAt, fromMonth }) => deletedAt === null && fromMonth <= month)
    .sort((a, b) => a.fromMonth.localeCompare(b.fromMonth) || a.id.localeCompare(b.id));
  for (const budget of inOrder) latest.set(budget.categoryId, budget);
  return [...latest.values()];
}

type Change = { categoryId: string | null; month: Month; amountCentavos: Centavos };

/**
 * What to save when the limit of a month is set. The months before it keep the limit they had,
 * so a budget that started earlier is not changed: a new one takes over from this month on.
 */
export function budgetChange(budgets: readonly Budget[], { categoryId, month, amountCentavos }: Change): BudgetInput {
  const now = budgetsOf(budgets, month).find((budget) => budget.categoryId === categoryId);
  return { ...(now?.fromMonth === month && { id: now.id }), categoryId, fromMonth: month, amountCentavos };
}

type Options = { month: Month; categoryIds: ReadonlySet<string> };

/** The one for all spending first, then the ones that are used up the most. */
export function budgetUse(
  budgets: readonly Budget[],
  entries: readonly LedgerEntry[],
  { month, categoryIds }: Options,
): BudgetUse[] {
  const ofMonth = entries.filter(({ date }) => monthOf(date) === month);
  const uses = budgetsOf(budgets, month).map((budget): BudgetUse => {
    const own = ofMonth.filter(
      ({ categoryId }) => budget.categoryId === null || knownCategory(categoryId, categoryIds) === budget.categoryId,
    );
    const spent = sumCentavos(own.map(({ amount }) => amount));
    const limit = budget.amountCentavos;
    // Whole numbers on both sides, so exactly 80 percent is never missed.
    const state = spent > limit ? "over" : spent * 100 >= limit * NEAR_PERCENT ? "near" : "normal";
    return { budget, spent, left: Math.max(0, limit - spent), over: Math.max(0, spent - limit), state };
  });
  const isOverall = ({ budget }: BudgetUse) => Number(budget.categoryId === null);
  const usedShare = ({ budget, spent }: BudgetUse) => spent / budget.amountCentavos;
  return uses.sort((a, b) => isOverall(b) - isOverall(a) || usedShare(b) - usedShare(a));
}
