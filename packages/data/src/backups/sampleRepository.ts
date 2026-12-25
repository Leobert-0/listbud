import { BACKUP_VERSION, type BackupRecords, backupSchema, err, ok } from "@listbud/domain";
import type { BackupRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";
import { validate } from "../validate";
import { hasRecords, restoredBackup } from "./restoredBackup";

export function createSampleBackups(store: SampleStore): BackupRepository {
  const { current, preferences } = store;
  const readRecords = (): BackupRecords => ({
    bills: store.bills.list(),
    billPeriods: store.billPeriods.list(),
    payments: store.payments.list(),
    expenses: store.expenses.list(),
    receipts: store.receipts.list(),
    customCategories: store.customCategories.list(),
    categoryPreferences: [...preferences.values()].filter(({ householdId }) => householdId === current.household.id),
    budgets: store.budgets.list(),
  });
  const isEmpty = () => {
    const { billPeriods, categoryPreferences, ...typed } = readRecords();
    return !hasRecords(typed);
  };
  return {
    create: async (now) =>
      validate(
        backupSchema,
        { app: "listbud", version: BACKUP_VERSION, createdAt: now.toISOString(), ...current, records: readRecords() },
        "[data/sample.backups.create]",
      ),
    canRestore: async () => ok(isEmpty()),
    async restore(backup) {
      if (!isEmpty()) {
        const context = "[data/sample.backups.restore]";
        return err({ code: "conflict", messageKey: "errors:backup.notEmpty", context });
      }
      const { household, members, records } = restoredBackup(backup);
      current.household = household;
      current.members = members;
      store.bills.put(records.bills);
      store.billPeriods.put(records.billPeriods);
      store.payments.put(records.payments);
      store.expenses.put(records.expenses);
      store.receipts.put(records.receipts);
      store.customCategories.put(records.customCategories);
      store.budgets.put(records.budgets);
      for (const preference of records.categoryPreferences) {
        preferences.set(`${household.id}_${preference.builtInId}`, preference);
      }
      return ok(undefined);
    },
  };
}
