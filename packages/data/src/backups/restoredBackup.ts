import type { Backup, BackupRecords } from "@listbud/domain";

/** The household as it was before anyone signed in: the server has not seen any of it. */
export function restoredBackup({
  household,
  members,
  records,
}: Backup): Pick<Backup, "household" | "members" | "records"> {
  const asNew = <T extends { rev: number }>(rows: readonly T[]): T[] => rows.map((row) => ({ ...row, rev: 0 }));
  return {
    household: { ...household, createdBy: null },
    members,
    records: {
      bills: asNew(records.bills),
      billPeriods: asNew(records.billPeriods),
      payments: asNew(records.payments),
      expenses: asNew(records.expenses),
      receipts: asNew(records.receipts).map((receipt) => ({ ...receipt, uploadStatus: "local", remotePath: null })),
      customCategories: asNew(records.customCategories),
      categoryPreferences: asNew(records.categoryPreferences),
      budgets: asNew(records.budgets),
    },
  };
}

/** What someone typed. Periods come from bills, and a hidden category is a setting. */
type Typed = Omit<BackupRecords, "billPeriods" | "categoryPreferences">;

export const hasRecords = (typed: { [Kind in keyof Typed]: readonly unknown[] }): boolean =>
  Object.values(typed).some((rows) => rows.length > 0);
