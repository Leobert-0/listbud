import type { EntityName } from "@listbud/domain";
import type { ListBudDb } from "../db";

/** Households are made by a function of the server, and not sent as rows. */
export type SyncedEntity = Exclude<EntityName, "households">;
/** Any synced record. @listbud/sync checks it with the schema of its kind before it comes here. */
export type AnyRecord = { householdId: string; rev: number; updatedAt: string; deletedAt: string | null } & Record<
  string,
  unknown
>;

/** The rows of one kind, by the ID that they have on the server. */
export function rowsOf(db: ListBudDb, entity: SyncedEntity) {
  const table = db.table<AnyRecord>(entity);
  /** On the device a changed category has two keys: its household and its name. */
  const keyOf = (id: string): string | [string, string] => {
    if (entity !== "categoryPreferences") return id;
    const at = id.indexOf("_");
    return [id.slice(0, at), id.slice(at + 1)];
  };
  return {
    table,
    get: (id: string) => table.get(keyOf(id)),
    put: (record: AnyRecord) => table.put(record),
    /** Takes the version of the server. What only this device knows stays: whether it still has to send the photo. */
    async replace(record: AnyRecord) {
      const mine = entity === "receipts" ? await table.get(keyOf(serverIdOf(entity, record))) : undefined;
      await table.put(mine ? { ...record, uploadStatus: mine.uploadStatus } : record);
    },
  };
}

export const serverIdOf = (entity: SyncedEntity, record: AnyRecord): string =>
  entity === "categoryPreferences" ? `${record.householdId}_${record.builtInId}` : String(record.id);
