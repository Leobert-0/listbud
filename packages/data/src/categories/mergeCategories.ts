import type { CategoryPreference, CustomCategory } from "@listbud/domain";
import { builtInCategories } from "@listbud/ledger";
import type { Category } from "../repositories";

/** Built-in categories in their own order with the household's changes, then custom ones by name. */
export function mergeCategories(
  preferences: readonly CategoryPreference[],
  customCategories: readonly CustomCategory[],
): Category[] {
  const builtIn = builtInCategories.map(({ id, kind, icon, nameKey }): Category => {
    const preference = preferences.find(({ builtInId }) => builtInId === id);
    const customName = preference?.renamedTo ?? null;
    return { id, kind, icon, hidden: preference?.hidden ?? false, nameKey: customName ? null : nameKey, customName };
  });
  const custom = customCategories
    .map(({ id, kind, icon, hidden, name }): Category => ({ id, kind, icon, hidden, nameKey: null, customName: name }))
    .sort((a, b) => (a.customName ?? "").localeCompare(b.customName ?? ""));
  return [...builtIn, ...custom];
}
