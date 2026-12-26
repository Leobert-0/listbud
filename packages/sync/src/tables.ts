import type { AnyRecord, SyncedEntity } from "@listbud/data";
import {
  billPeriodSchema,
  billSchema,
  budgetSchema,
  categoryPreferenceSchema,
  customCategorySchema,
  expenseSchema,
  paymentSchema,
  receiptSchema,
} from "@listbud/domain";
import type { z } from "zod";

type TableDefinition = {
  table: string;
  schema: z.ZodType;
  fields: readonly string[];
  /** An object in the app is a few columns on the server. The value goes in front of their names. */
  nested?: Readonly<Record<string, { prefix: string; fields: readonly string[] }>>;
  /** Stays on the device. */
  local?: readonly string[];
};

const keysOf = (schema: { shape: object }) => Object.keys(schema.shape);

export const syncedTables: Record<SyncedEntity, TableDefinition> = {
  bills: {
    table: "bills",
    schema: billSchema,
    fields: keysOf(billSchema),
    nested: { recurrence: { prefix: "", fields: ["frequency", "firstDueOn", "lastDueOn"] } },
  },
  billPeriods: {
    table: "bill_periods",
    schema: billPeriodSchema,
    fields: keysOf(billPeriodSchema),
    nested: { usage: { prefix: "usage_", fields: ["quantity", "unit"] } },
  },
  payments: { table: "payments", schema: paymentSchema, fields: keysOf(paymentSchema) },
  expenses: { table: "expenses", schema: expenseSchema, fields: keysOf(expenseSchema) },
  receipts: {
    table: "receipts",
    schema: receiptSchema,
    fields: keysOf(receiptSchema),
    nested: { linkedTo: { prefix: "linked_", fields: ["entity", "id"] } },
    local: ["uploadStatus"],
  },
  customCategories: { table: "custom_categories", schema: customCategorySchema, fields: keysOf(customCategorySchema) },
  categoryPreferences: {
    table: "category_preferences",
    schema: categoryPreferenceSchema,
    fields: keysOf(categoryPreferenceSchema),
  },
  budgets: { table: "budgets", schema: budgetSchema, fields: keysOf(budgetSchema) },
};

const snake = (name: string) => name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/** The server sets these itself. */
const OWNED_BY_SERVER: ReadonlySet<string> = new Set(["rev", "updatedAt"]);

type Cell = { column: string; path: readonly [field: string, inside?: string] };

function cellsOf(entity: SyncedEntity): Cell[] {
  const { fields, nested = {}, local = [] } = syncedTables[entity];
  return fields
    .filter((field) => !local.includes(field))
    .flatMap((field): Cell[] => {
      const inside = nested[field];
      if (!inside) return [{ column: snake(field), path: [field] }];
      return inside.fields.map((name) => ({ column: inside.prefix + snake(name), path: [field, name] }));
    });
}

function read(record: Record<string, unknown>, [field, inside]: Cell["path"]): unknown {
  const value = record[field] ?? null;
  return inside === undefined || value === null ? value : ((value as Record<string, unknown>)[inside] ?? null);
}

/** Every column that the app knows about, by the name it has on the server. */
export const columnsOf = (entity: SyncedEntity): string[] => cellsOf(entity).map(({ column }) => column);

/** A record as the server stores it. */
export function toRow(entity: SyncedEntity, record: object): Record<string, unknown> {
  const known = record as Record<string, unknown>;
  const cells = cellsOf(entity).filter(({ column }) => ![...OWNED_BY_SERVER].map(snake).includes(column));
  const row = Object.fromEntries(cells.map(({ column, path }) => [column, read(known, path)]));
  // On the device its key is the household and the category together. Every table on the server has one ID.
  if (entity === "categoryPreferences") row.id = `${known.householdId}_${known.builtInId}`;
  return row;
}

/** The server writes moments with microseconds and an offset. The app has one way to write them. */
const inOneForm = (column: string, value: unknown) =>
  column.endsWith("_at") && typeof value === "string" ? new Date(value).toISOString() : value;

/** A row of the server as the app stores it. Throws when it does not fit, such as one from a newer app. */
export function fromRow(entity: SyncedEntity, row: Record<string, unknown>): AnyRecord {
  const { schema, nested = {} } = syncedTables[entity];
  const record: Record<string, unknown> = {};
  for (const { column, path } of cellsOf(entity)) {
    const [field, inside] = path;
    const value = inOneForm(column, row[column] ?? null);
    if (inside === undefined) record[field] = value;
    else record[field] = { ...(record[field] as object | undefined), [inside]: value };
  }
  for (const field of Object.keys(nested)) {
    // Without a unit there is no usage, and without a record there is no link.
    if (Object.values(record[field] as object).every((value) => value === null)) record[field] = null;
  }
  if (entity === "receipts") record.uploadStatus = record.remotePath === null ? "local" : "uploaded";
  return schema.parse(record) as AnyRecord;
}

/** Whether a person would see any difference. */
export function isSameContent(entity: SyncedEntity, a: object, b: object): boolean {
  const seen = (record: object) => {
    const { deleted_at, remote_path: _, ...row } = toRow(entity, record);
    return JSON.stringify([deleted_at !== null, row], (key, value) => inOneForm(key, value));
  };
  return seen(a) === seen(b);
}
