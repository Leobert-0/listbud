import {
  billPeriodSchema,
  billSchema,
  budgetSchema,
  categoryPreferenceSchema,
  customCategorySchema,
  type EntityName,
  expenseSchema,
  paymentSchema,
  receiptSchema,
} from "@listbud/domain";

/** Households are made by a function of the server, and not sent as rows. */
export type SyncedEntity = Exclude<EntityName, "households">;

type TableDefinition = {
  table: string;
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
    fields: keysOf(billSchema),
    nested: { recurrence: { prefix: "", fields: ["frequency", "firstDueOn", "lastDueOn"] } },
  },
  billPeriods: {
    table: "bill_periods",
    fields: keysOf(billPeriodSchema),
    nested: { usage: { prefix: "usage_", fields: ["quantity", "unit"] } },
  },
  payments: { table: "payments", fields: keysOf(paymentSchema) },
  expenses: { table: "expenses", fields: keysOf(expenseSchema) },
  receipts: {
    table: "receipts",
    fields: keysOf(receiptSchema),
    nested: { linkedTo: { prefix: "linked_", fields: ["entity", "id"] } },
    local: ["uploadStatus"],
  },
  customCategories: { table: "custom_categories", fields: keysOf(customCategorySchema) },
  categoryPreferences: { table: "category_preferences", fields: keysOf(categoryPreferenceSchema) },
  budgets: { table: "budgets", fields: keysOf(budgetSchema) },
};

const snake = (name: string) => name.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/** The server sets these itself. */
const OWNED_BY_SERVER: ReadonlySet<string> = new Set(["rev", "updatedAt"]);

type Cell = { column: string; read: (record: Record<string, unknown>) => unknown };

function cellsOf(entity: SyncedEntity): Cell[] {
  const { fields, nested = {}, local = [] } = syncedTables[entity];
  return fields
    .filter((field) => !local.includes(field))
    .flatMap((field): Cell[] => {
      const inside = nested[field];
      if (!inside) return [{ column: snake(field), read: (record) => record[field] ?? null }];
      return inside.fields.map((name) => ({
        column: inside.prefix + snake(name),
        read: (record) => (record[field] as Record<string, unknown> | null)?.[name] ?? null,
      }));
    });
}

/** Every column that the app knows about, by the name it has on the server. */
export const columnsOf = (entity: SyncedEntity): string[] => cellsOf(entity).map(({ column }) => column);

/** A record as the server stores it. */
export function toRow(entity: SyncedEntity, record: object): Record<string, unknown> {
  const known = record as Record<string, unknown>;
  const cells = cellsOf(entity).filter(({ column }) => ![...OWNED_BY_SERVER].map(snake).includes(column));
  const row = Object.fromEntries(cells.map(({ column, read }) => [column, read(known)]));
  // On the device its key is the household and the category together. Every table on the server has one ID.
  if (entity === "categoryPreferences") row.id = `${known.householdId}_${known.builtInId}`;
  return row;
}
