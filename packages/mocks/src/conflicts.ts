import type { Expense, SyncConflict } from "@listbud/domain";
import { MARCO, sampleId } from "./records";

/** One expense that two phones changed: the household has one amount, and this phone has another one with a note. */
export function createSampleConflicts(expenses: readonly Expense[]): SyncConflict[] {
  const theirs = expenses.find(({ categoryId }) => categoryId === "home-supplies");
  if (!theirs) return [];
  const mine: Expense = {
    ...theirs,
    amountCentavos: theirs.amountCentavos + 85_00,
    paidBy: MARCO,
    note: "With the delivery",
  };
  return [{ id: sampleId("C", 1), entity: "expenses", entityId: theirs.id, mine, theirs, createdAt: theirs.updatedAt }];
}
