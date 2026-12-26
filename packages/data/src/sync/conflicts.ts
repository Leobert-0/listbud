import type { ListBudDb } from "../db";
import { attempt, dataOf } from "../local/attempt";
import { noteChange } from "../local/noteChange";
import type { ConflictRepository } from "../repositories";
import { notFound } from "../validate";
import { type AnyRecord, rowsOf, type SyncedEntity } from "./recordTables";

/** Only sync makes conflicts. Here the person settles them. */
export function createLocalConflicts(db: ListBudDb): ConflictRepository {
  const find = async (id: string) => (await db.conflicts.get(id)) ?? dataOf(notFound("[data/conflicts.find]"));
  return {
    list: () => attempt("[data/conflicts.list]", () => db.conflicts.orderBy("createdAt").toArray()),

    // It is in use already.
    keepTheirs: (id) =>
      attempt("[data/conflicts.keepTheirs]", async () => {
        await find(id);
        await db.conflicts.delete(id);
      }),

    useMine: (id) =>
      attempt("[data/conflicts.useMine]", () =>
        db.transaction("rw", db.tables, async () => {
          const { entity, entityId, mine } = await find(id);
          const rows = rowsOf(db, entity as SyncedEntity);
          const current = (await rows.get(entityId)) ?? dataOf(notFound("[data/conflicts.useMine]"));
          // With the number of the version that it replaces, the server takes it like any other edit.
          const { rev } = current;
          await rows.replace({ ...(mine as AnyRecord), rev, updatedAt: new Date().toISOString() });
          await noteChange(db, entity, entityId, "update");
          await db.conflicts.delete(id);
        }),
      ),
  };
}
