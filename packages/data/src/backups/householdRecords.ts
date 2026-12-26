import { type BackupRecords, type EntityName, newId } from "@listbud/domain";
import type { ListBudDb } from "../db";
import type { LocalTables } from "../local/localTables";
import { NEVER_SENT } from "../local/noteChange";

/** Every record that was not deleted. */
export async function readRecords(tables: LocalTables, householdId: string): Promise<BackupRecords> {
  return {
    bills: await tables.bills.list(),
    billPeriods: await tables.billPeriods.list(),
    payments: await tables.payments.list(),
    expenses: await tables.expenses.list(),
    receipts: await tables.receipts.list(),
    customCategories: await tables.customCategories.list(),
    categoryPreferences: await tables.db.categoryPreferences.where({ householdId }).toArray(),
    budgets: await tables.budgets.list(),
  };
}

/** Everything of a household, also what was deleted and what waits to be sent. The photos stay until the next clean-up. */
export async function clearHousehold(db: ListBudDb, householdId: string): Promise<void> {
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

/** Writes records that the server has not seen, as if someone had typed all of them now. */
export async function addNewRecords(db: ListBudDb, records: BackupRecords): Promise<void> {
  await db.bills.bulkPut(records.bills);
  await db.billPeriods.bulkPut(records.billPeriods);
  await db.payments.bulkPut(records.payments);
  await db.expenses.bulkPut(records.expenses);
  await db.receipts.bulkPut(records.receipts);
  await db.customCategories.bulkPut(records.customCategories);
  await db.categoryPreferences.bulkPut(records.categoryPreferences);
  await db.budgets.bulkPut(records.budgets);
  await db.outbox.bulkAdd(outboxOf(records));
}

function outboxOf({ categoryPreferences, ...records }: BackupRecords) {
  const createdAt = new Date().toISOString();
  const entry = (entity: EntityName, entityId: string) => ({
    id: newId(),
    entity,
    entityId,
    op: "insert" as const,
    createdAt,
    ...NEVER_SENT,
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
