import { BACKUP_VERSION, backupSchema, err } from "@listbud/domain";
import { attempt, dataOf } from "../local/attempt";
import { findHouseholdId, markRestored, requireHouseholdId, setHouseholdId } from "../local/currentHousehold";
import type { LocalTables } from "../local/localTables";
import type { BackupRepository } from "../repositories";
import { notFound, validate } from "../validate";
import { addNewRecords, clearHousehold, readRecords } from "./householdRecords";
import { hasRecords, restoredBackup } from "./restoredBackup";

export function createLocalBackups(tables: LocalTables): BackupRepository {
  const { db } = tables;

  /** Never one that is on the server, because other people may have records in it. */
  async function isEmpty(): Promise<boolean> {
    const householdId = await findHouseholdId(db);
    if (householdId === undefined) return true;
    if ((await db.households.get(householdId))?.createdBy) return false;
    const { billPeriods, categoryPreferences, ...typed } = await readRecords(tables, householdId);
    return !hasRecords(typed);
  }

  return {
    create: (now) =>
      attempt("[data/backups.create]", () =>
        // One reading, so that no payment is there without its bill.
        db.transaction("r", db.tables, async () => {
          const householdId = await requireHouseholdId(db);
          const household = (await db.households.get(householdId)) ?? dataOf(notFound("[data/backups.create]"));
          const members = await db.members.where({ householdId }).toArray();
          const records = await readRecords(tables, householdId);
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
          const empty = await findHouseholdId(db);
          if (empty !== undefined) await clearHousehold(db, empty);
          const { household, members, records } = restoredBackup(backup);
          await db.households.put(household);
          await db.members.bulkPut(members);
          await addNewRecords(db, records);
          await setHouseholdId(db, household.id);
          await markRestored(db);
        }),
      ),
  };
}
