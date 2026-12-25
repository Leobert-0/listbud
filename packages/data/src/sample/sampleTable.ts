import { newId, ok, type Result } from "@listbud/domain";
import type { z } from "zod";
import type { SyncedKeys, SyncedRecord } from "../syncedRecord";
import { notFound, validate } from "../validate";

/** One kind of record, in memory, with the same rules as the database: checked, filtered and never really deleted. */
export type SampleTable<T extends SyncedRecord> = {
  list(): T[];
  /** Every record, deleted ones included. */
  all(): T[];
  find(id: string): Result<T>;
  save(fields: Omit<T, SyncedKeys> & { id?: string | undefined }): Result<T>;
  remove(id: string): Result<void>;
  /** Records that were checked already, as they are. */
  put(records: readonly T[]): void;
};

export function createSampleTable<T extends SyncedRecord>(options: {
  name: string;
  schema: z.ZodType<T>;
  rows: readonly T[];
  householdId: () => string;
}): SampleTable<T> {
  const { name, schema, householdId } = options;
  const rows = new Map(options.rows.map((row) => [row.id, row]));
  const isVisible = (row: T): boolean => row.deletedAt === null && row.householdId === householdId();

  const find = (id: string): Result<T> => {
    const row = rows.get(id);
    return row && isVisible(row) ? ok(row) : notFound(`[data/sample.${name}.find]`);
  };

  const write = (record: unknown): Result<T> => {
    const checked = validate(schema, record, `[data/sample.${name}.save]`);
    if (checked.ok) rows.set(checked.data.id, checked.data);
    return checked;
  };

  return {
    list: () => [...rows.values()].filter(isVisible),
    all: () => [...rows.values()],
    find,
    save(fields) {
      const id = fields.id ?? newId();
      return write({
        ...fields,
        id,
        householdId: householdId(),
        rev: rows.get(id)?.rev ?? 0,
        updatedAt: new Date().toISOString(),
        deletedAt: null,
      });
    },
    remove(id) {
      const found = find(id);
      if (!found.ok) return found;
      const now = new Date().toISOString();
      const removed = write({ ...found.data, updatedAt: now, deletedAt: now });
      return removed.ok ? ok(undefined) : removed;
    },
    put(records) {
      for (const record of records) rows.set(record.id, record);
    },
  };
}
