import { type Centavos, type LocalDate, sumCentavos } from "@listbud/domain";
import { knownCategory, type LedgerEntry, ledgerEntries, monthOf } from "@listbud/ledger";
import type { AskRecords } from "../records";
import type { LookupArgs, RecordRef } from "../schemas";
import { MAX_RECORDS_OF_TOTAL } from "./constants";

export type SpendingGroup = {
  /** A category ID, or a month such as "2026-12". */
  key: string;
  label: string;
  amountCentavos: Centavos;
};
export type SpendingFound = {
  name: "get_spending";
  from: LocalDate;
  to: LocalDate;
  /** Null for all spending. */
  category: { id: string; name: string } | null;
  /** Payments of bills and expenses, as in Reports. */
  totalCentavos: Centavos;
  count: number;
  /** Categories with the largest first, or months in order. Empty when it was not asked for. */
  groups: SpendingGroup[];
  /** Empty when there are too many to show. */
  records: RecordRef[];
};

/** Null when there is no such category. "Nothing was spent" would not be true then. */
export function getSpending(
  { from, to, categoryId, groupBy }: LookupArgs<"get_spending">,
  { payments, expenses, bills, categories }: AskRecords,
): SpendingFound | null {
  const category = categories.find(({ id }) => id === categoryId) ?? null;
  if (categoryId !== undefined && !category) return null;
  const nameOf = new Map(categories.map(({ id, name }) => [id, name]));
  const categoryIds = new Set(nameOf.keys());
  const categoryOf = (entry: LedgerEntry) => knownCategory(entry.categoryId, categoryIds);
  const entries = ledgerEntries({ payments, expenses, bills, from, to }).filter(
    (entry) => !category || categoryOf(entry) === category.id,
  );

  const groups = (): SpendingGroup[] => {
    if (groupBy === "category") {
      return addUp(entries, categoryOf, (id) => nameOf.get(id) ?? id).sort(
        (a, b) => b.amountCentavos - a.amountCentavos,
      );
    }
    if (groupBy === "month") {
      return addUp(
        entries,
        ({ date }) => monthOf(date),
        (month) => month,
      ).sort((a, b) => a.key.localeCompare(b.key));
    }
    return [];
  };
  return {
    name: "get_spending",
    from,
    to,
    category: category && { id: category.id, name: category.name },
    totalCentavos: sumCentavos(entries.map(({ amount }) => amount)),
    count: entries.length,
    groups: groups(),
    records:
      entries.length > MAX_RECORDS_OF_TOTAL
        ? []
        : entries
            .toSorted((a, b) => b.date.localeCompare(a.date))
            .map(({ id, source }) => ({ entity: source === "payment" ? "payments" : "expenses", id })),
  };
}

function addUp(
  entries: readonly LedgerEntry[],
  keyOf: (entry: LedgerEntry) => string,
  labelOf: (key: string) => string,
): SpendingGroup[] {
  const amounts = new Map<string, Centavos>();
  for (const entry of entries) amounts.set(keyOf(entry), (amounts.get(keyOf(entry)) ?? 0) + entry.amount);
  return [...amounts].map(([key, amountCentavos]) => ({ key, label: labelOf(key), amountCentavos }));
}
