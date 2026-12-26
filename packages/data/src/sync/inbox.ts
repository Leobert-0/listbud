import type { ListBudDb } from "../db";
import { CURSOR_PREFIX, findHouseholdId } from "../local/currentHousehold";
import { type AnyRecord, rowsOf, type SyncedEntity, serverIdOf } from "./recordTables";

export type Inbox = {
  /** Up to which moment of the server this kind was read. Null before the first time. */
  cursor(entity: SyncedEntity): Promise<string | null>;
  /**
   * Stores a page of the server together with how far it goes. Returns how many records are different now.
   * Leaves out what waits to be sent: sending it finds out whether both sides changed.
   */
  apply(entity: SyncedEntity, page: { householdId: string; records: AnyRecord[]; cursor: string }): Promise<number>;
};

export function createInbox(db: ListBudDb): Inbox {
  return {
    cursor: async (entity) => (await db.syncState.get(CURSOR_PREFIX + entity))?.value ?? null,

    apply: (entity, { householdId, records, cursor }) =>
      db.transaction("rw", db.tables, async () => {
        // The person may have opened another household while this page was on its way.
        if ((await findHouseholdId(db)) !== householdId) throw new Error("Another household is open");
        const rows = rowsOf(db, entity);
        const waiting = new Set((await db.outbox.where({ entity }).toArray()).map(({ entityId }) => entityId));
        let changed = 0;
        for (const record of records) {
          const id = serverIdOf(entity, record);
          if (waiting.has(id)) continue;
          // Pages overlap, so most of what comes is known already.
          if (((await rows.get(id))?.rev ?? 0) >= record.rev) continue;
          await rows.replace(record);
          changed += 1;
        }
        await db.syncState.put({ key: CURSOR_PREFIX + entity, value: cursor });
        return changed;
      }),
  };
}
