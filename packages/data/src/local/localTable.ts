import { type EntityName, newId } from "@listbud/domain";
import Dexie, { type Table } from "dexie";
import type { z } from "zod";
import type { ListBudDb } from "../db";
import type { DateRange, SaveOptions } from "../repositories";
import type { SyncedKeys, SyncedRecord } from "../syncedRecord";
import { notFound, validate } from "../validate";
import { dataOf } from "./attempt";
import { findHouseholdId, requireHouseholdId } from "./currentHousehold";
import { noteChange } from "./noteChange";

/** One kind of synced record. These methods throw; the repositories run them in attempt(). */
export type LocalTable<T extends SyncedRecord> = {
  /** Dexie wants every table of a transaction named at its start. These are the ones that a save needs. */
  tables: Table[];
  list(range?: Partial<DateRange>): Promise<T[]>;
  /** By an index of its own, such as the periods of one bill. */
  listBy(index: keyof T & string, value: string): Promise<T[]>;
  find(id: string): Promise<T>;
  save(fields: Omit<T, SyncedKeys> & { id?: string | undefined }, options?: SaveOptions): Promise<T>;
  remove(id: string): Promise<void>;
};

export function createLocalTable<T extends SyncedRecord>(options: {
  db: ListBudDb;
  table: Table<T, string>;
  entity: EntityName;
  schema: z.ZodType<T>;
  /** The date in the index [householdId+date]. Without one, list() takes no range. */
  dateField?: keyof T & string;
}): LocalTable<T> {
  const { db, table, entity, schema, dateField } = options;
  const tables: Table[] = [table, db.outbox, db.syncState];
  const isKept = (row: T) => row.deletedAt === null;

  async function find(id: string): Promise<T> {
    const row = await table.get(id);
    const isVisible = row && isKept(row) && row.householdId === (await findHouseholdId(db));
    return isVisible ? row : dataOf(notFound(`[data/local.${entity}.find]`));
  }

  async function write(record: unknown, op: "insert" | "update"): Promise<T> {
    const checked = dataOf(validate(schema, record, `[data/local.${entity}.save]`));
    await table.put(checked);
    await noteChange(db, entity, checked.id, op);
    return checked;
  }

  /**
   * Usually the number that the server gave. When somebody else's version came while the form was open, the one before
   * it: then sending this finds two versions and keeps both.
   */
  async function revOf(existing: T | undefined, basedOn: string | undefined): Promise<number> {
    if (!existing) return 0;
    if (basedOn === undefined || existing.updatedAt === basedOn) return existing.rev;
    // Changed on this device, such as in another window. The server knows nothing of it yet.
    const isWaiting = (await db.outbox.where({ entity, entityId: existing.id }).count()) > 0;
    return isWaiting ? existing.rev : Math.max(0, existing.rev - 1);
  }

  return {
    tables,
    find,
    async list({ from, to } = {}) {
      const householdId = await findHouseholdId(db);
      if (householdId === undefined) return [];
      const rows = dateField
        ? table
            .where(`[householdId+${dateField}]`)
            .between([householdId, from ?? Dexie.minKey], [householdId, to ?? Dexie.maxKey], true, true)
        : table.where("householdId").equals(householdId);
      return rows.filter(isKept).toArray();
    },
    async listBy(index, value) {
      const householdId = await findHouseholdId(db);
      const rows = table.where(index).equals(value);
      return rows.filter((row) => isKept(row) && row.householdId === householdId).toArray();
    },
    save: async (fields, { basedOn } = {}) =>
      db.transaction("rw", tables, async () => {
        const householdId = await requireHouseholdId(db);
        const id = fields.id ?? newId();
        const existing = await table.get(id);
        const now = new Date().toISOString();
        const synced = { id, householdId, rev: await revOf(existing, basedOn), updatedAt: now, deletedAt: null };
        return write({ ...fields, ...synced }, existing ? "update" : "insert");
      }),
    /** Only marks it, so that the other phones hear about it. */
    remove: async (id) =>
      db.transaction("rw", tables, async () => {
        const found = await find(id);
        const now = new Date().toISOString();
        await write({ ...found, updatedAt: now, deletedAt: now }, "update");
      }),
  };
}
