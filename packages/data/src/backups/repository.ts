import { BACKUP_VERSION, type BackupRecords, backupSchema, type EntityName, err, newId } from "@listbud/domain";
import { attempt, dataOf } from "../local/attempt";
import { findHouseholdId, requireHouseholdId, setHouseholdId } from "../local/currentHousehold";
import type { LocalTables } from "../local/localTables";
import type { BackupRepository } from "../repositories";
import { notFound, validate } from "../validate";
import { hasRecords, restoredBackup } from "./restoredBackup";

export function createLocalBackups(tables: LocalTables): BackupRepository {
  const { db } = tables;

  async function readRecords(householdId: string): Promise<BackupRecords> {
    return {
      bills: await tables.bills.list(),
      billPeriods: await tables.billPeriods.list(),
      payments: await tables.payments.list(),
      expenses: await tables.expenses.list(),
      receipts: await tables.receipts.list(),
      customCategories: await tables.customCategories.list(),
      categoryPreferences: await db.categoryPreferences.where({ householdId }).toArray(),
      budgets: await tables.budgets.list(),
    };
  }

  /** Never one that is on the server, because other people may have records in it. */
  async function isEmpty(): Promise<boolean> {
    const householdId = await findHouseholdId(db);
    if (householdId === undefined) return true;
    if ((await db.households.get(householdId))?.createdBy) return false;
    const { billPeriods, categoryPreferences, ...typed } = await readRecords(householdId);
    return !hasRecords(typed);
  }

  /** What is left of the empty household: its name, its settings and records that were deleted. */
  async function clearHousehold(): Promise<void> {
    const householdId = await findHouseholdId(db);
    if (householdId === undefined) return;
    await db.households.delete(householdId);
    for (const table of [
      db.members,
      db.bills,
      db.billPeriods,
      db.payments,
      db.expenses,
      db.receipts,
      db.customCategories,
      db.categoryPreferences,
      db.budgets,
    ]) {
      await table.where("householdId").equals(householdId).delete();
    }
    await db.outbox.clear();
  }

  return {
    create: (now) =>
      attempt("[data/backups.create]", () =>
        // One reading, so that no payment is there without its bill.
        db.transaction("r", db.tables, async () => {
          const householdId = await requireHouseholdId(db);
          const household = (await db.households.get(householdId)) ?? dataOf(notFound("[data/backups.create]"));
          const members = await db.members.where({ householdId }).toArray();
          const records = await readRecords(householdId);
          const backup = {
            app: "listbud",
            version: BACKUP_VERSION,
            createdAt: now.toISOString(),
            household,
            members,
            records,
          };
          // A file that could not be restored must be noticed now, and not on the day it is needed.
          return dataOf(validate(backupSchema, backup, "[data/backups.create]"));
        }),
      ),

    canRestore: () => attempt("[data/backups.canRestore]", () => db.transaction("r", db.tables, isEmpty)),

    restore: (backup) =>
      attempt("[data/backups.restore]", () =>
        db.transaction("rw", db.tables, async () => {
          if (!(await isEmpty())) {
            dataOf(err({ code: "conflict", messageKey: "errors:backup.notEmpty", context: "[data/backups.restore]" }));
          }
          await clearHousehold();
          const { household, members, records } = restoredBackup(backup);
          await db.households.put(household);
          await db.members.bulkPut(members);
          await db.bills.bulkPut(records.bills);
          await db.billPeriods.bulkPut(records.billPeriods);
          await db.payments.bulkPut(records.payments);
          await db.expenses.bulkPut(records.expenses);
          await db.receipts.bulkPut(records.receipts);
          await db.customCategories.bulkPut(records.customCategories);
          await db.categoryPreferences.bulkPut(records.categoryPreferences);
          await db.budgets.bulkPut(records.budgets);
          await db.outbox.bulkAdd(outboxOf(records));
          await setHouseholdId(db, household.id);
        }),
      ),
  };
}

/** The same entries as if someone had typed all of it now. */
function outboxOf({ categoryPreferences, ...records }: BackupRecords) {
  const createdAt = new Date().toISOString();
  const entry = (entity: EntityName, entityId: string) => ({
    id: newId(),
    entity,
    entityId,
    op: "insert" as const,
    createdAt,
    attempts: 0,
    lastError: null,
  });
  return [
    ...(Object.entries(records) as [keyof typeof records, readonly { id: string }[]][]).flatMap(([entity, rows]) =>
      rows.map(({ id }) => entry(entity, id)),
    ),
    ...categoryPreferences.map(({ householdId, builtInId }) =>
      entry("categoryPreferences", `${householdId}_${builtInId}`),
    ),
  ];
}
