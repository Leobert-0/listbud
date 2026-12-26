import { type Centavos, type LocalDate, sumCentavos } from "@listbud/domain";
import { knownCategory } from "@listbud/ledger";
import type { AskRecords } from "../records";
import type { LookupArgs, RecordRef } from "../schemas";
import { fits, fitsCategory } from "../words";
import { MAX_EXPENSES_FOUND } from "./constants";

export type ExpenseRow = {
  id: string;
  /** May be empty. The category then says what it was. */
  merchant: string;
  category: string;
  spentOn: LocalDate;
  amountCentavos: Centavos;
};
export type ExpensesFound = {
  name: "find_expenses";
  /** The latest first. */
  rows: ExpenseRow[];
  /** How many there are. `rows` has the first 10. */
  count: number;
  /** Of all that are found. */
  totalCentavos: Centavos;
  records: RecordRef[];
};

/** By shop, note or category. An empty search finds the latest. */
export function findExpenses(
  { search, from, to }: LookupArgs<"find_expenses">,
  { expenses, categories }: AskRecords,
): ExpensesFound {
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const categoryIds = new Set(categoryById.keys());
  const categoryOf = (id: string) => categoryById.get(knownCategory(id, categoryIds));
  const found = expenses
    .filter(
      ({ merchant, note, categoryId, spentOn, deletedAt }) =>
        deletedAt === null &&
        (from === undefined || spentOn >= from) &&
        (to === undefined || spentOn <= to) &&
        (search.trim() === "" ||
          fits(merchant, search) ||
          fits(note, search) ||
          fitsCategory(categoryOf(categoryId), search)),
    )
    .sort((a, b) => b.spentOn.localeCompare(a.spentOn) || b.id.localeCompare(a.id));
  const rows = found.slice(0, MAX_EXPENSES_FOUND).map(({ id, merchant, categoryId, spentOn, amountCentavos }) => ({
    id,
    merchant,
    category: categoryOf(categoryId)?.name ?? "",
    spentOn,
    amountCentavos,
  }));
  return {
    name: "find_expenses",
    rows,
    count: found.length,
    totalCentavos: sumCentavos(found.map(({ amountCentavos }) => amountCentavos)),
    records: rows.map(({ id }) => ({ entity: "expenses", id })),
  };
}
