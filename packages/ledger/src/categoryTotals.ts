import { type Centavos, sumCentavos } from "@listbud/domain";
import type { LedgerEntry } from "./ledgerEntries";

/** With more categories than this, the smallest ones are put together. */
const MANY_CATEGORIES = 8;
const SMALL_SHARE = 0.01;

export type CategoryTotal = {
  categoryId: string;
  amount: Centavos;
  /** Of everything that was spent, from 0 to 1. Only for the length of a bar. */
  share: number;
};
export type CategoryTotals = {
  /** The largest first. */
  categories: CategoryTotal[];
  /** Each under 1 percent, and only when there are more than eight categories. */
  smaller: { count: number; amount: Centavos; share: number } | null;
};

/** The records of a category that was deleted count under "other". They keep their own ID. */
export const knownCategory = (id: string, existingIds: ReadonlySet<string>): string =>
  existingIds.has(id) ? id : "other";

export function categoryTotals(entries: readonly LedgerEntry[], existingIds: ReadonlySet<string>): CategoryTotals {
  const total = sumCentavos(entries.map(({ amount }) => amount));
  const shareOf = (amount: Centavos) => (total === 0 ? 0 : amount / total);
  const amounts = new Map<string, Centavos>();
  for (const { categoryId, amount } of entries) {
    const id = knownCategory(categoryId, existingIds);
    amounts.set(id, (amounts.get(id) ?? 0) + amount);
  }
  const all = [...amounts]
    .map(([categoryId, amount]) => ({ categoryId, amount, share: shareOf(amount) }))
    .sort((a, b) => b.amount - a.amount || a.categoryId.localeCompare(b.categoryId));
  const small = all.length > MANY_CATEGORIES ? all.filter(({ share }) => share < SMALL_SHARE) : [];
  // Putting one category alone under another name would only hide it.
  if (small.length < 2) return { categories: all, smaller: null };
  const amount = sumCentavos(small.map((row) => row.amount));
  return {
    categories: all.slice(0, all.length - small.length),
    smaller: { count: small.length, amount, share: shareOf(amount) },
  };
}
