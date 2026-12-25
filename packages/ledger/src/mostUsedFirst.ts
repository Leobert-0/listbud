import type { Expense } from "@listbud/domain";

/** For the chips of a form. Categories that are used equally often keep their own order. */
export function mostUsedFirst<Category extends { id: string }>(
  categories: readonly Category[],
  expenses: readonly Pick<Expense, "categoryId">[],
): Category[] {
  const uses = new Map<string, number>();
  for (const { categoryId } of expenses) uses.set(categoryId, (uses.get(categoryId) ?? 0) + 1);
  return categories.toSorted((a, b) => (uses.get(b.id) ?? 0) - (uses.get(a.id) ?? 0));
}
