import type { SyncedEntity } from "@listbud/data";

/** How a value is written. */
export type ValueKind =
  | "money"
  | "date"
  | "text"
  | "category"
  | "method"
  | "person"
  | "repeat"
  | "reminders"
  | "usage"
  | "link"
  | "hidden"
  | "deleted";
type LabelKey =
  | "bills:detail.usage"
  | "bills:form.accountLabel"
  | "bills:form.amount"
  | "bills:form.category"
  | "bills:form.firstDueOn"
  | "bills:form.name"
  | "bills:form.notes"
  | "bills:form.reminders"
  | "bills:form.repeat"
  | "budgets:form.amount"
  | "expenses:detail.by"
  | "expenses:detail.method"
  | "expenses:detail.note"
  | "expenses:form.amount"
  | "expenses:form.category"
  | "expenses:form.date"
  | "expenses:form.merchant"
  | "settings:categories.name"
  | "settings:export.column.reference"
  | "sync:field.hidden"
  | "sync:field.lastDueOn"
  | "sync:field.linkedTo"
  | "sync:field.provider"
  | "sync:field.record";
type Field = { path: string; label: LabelKey; kind: ValueKind };
export type ChangedField = Omit<Field, "path"> & { path: string; theirs: unknown; mine: unknown };

const field = (path: string, label: LabelKey, kind: ValueKind): Field => ({ path, label, kind });

/** What a person sees of each record, in the order of its form. */
const FIELDS: Record<SyncedEntity, readonly Field[]> = {
  bills: [
    field("name", "bills:form.name", "text"),
    field("provider", "sync:field.provider", "text"),
    field("categoryId", "bills:form.category", "category"),
    field("defaultAmountCentavos", "bills:form.amount", "money"),
    field("recurrence.frequency", "bills:form.repeat", "repeat"),
    field("recurrence.firstDueOn", "bills:form.firstDueOn", "date"),
    field("recurrence.lastDueOn", "sync:field.lastDueOn", "date"),
    field("reminderDays", "bills:form.reminders", "reminders"),
    field("accountLabel", "bills:form.accountLabel", "text"),
    field("notes", "bills:form.notes", "text"),
  ],
  billPeriods: [field("amountCentavos", "bills:form.amount", "money"), field("usage", "bills:detail.usage", "usage")],
  payments: [
    field("amountCentavos", "bills:form.amount", "money"),
    field("paidOn", "expenses:form.date", "date"),
    field("method", "expenses:detail.method", "method"),
    field("paidBy", "expenses:detail.by", "person"),
    field("reference", "settings:export.column.reference", "text"),
    field("note", "expenses:detail.note", "text"),
  ],
  expenses: [
    field("amountCentavos", "expenses:form.amount", "money"),
    field("categoryId", "expenses:form.category", "category"),
    field("spentOn", "expenses:form.date", "date"),
    field("merchant", "expenses:form.merchant", "text"),
    field("method", "expenses:detail.method", "method"),
    field("paidBy", "expenses:detail.by", "person"),
    field("note", "expenses:detail.note", "text"),
  ],
  receipts: [field("linkedTo", "sync:field.linkedTo", "link")],
  customCategories: [field("name", "settings:categories.name", "text")],
  categoryPreferences: [
    field("renamedTo", "settings:categories.name", "text"),
    field("hidden", "sync:field.hidden", "hidden"),
  ],
  budgets: [field("amountCentavos", "budgets:form.amount", "money")],
};

const read = (record: Readonly<Record<string, unknown>>, path: string): unknown =>
  path.split(".").reduce<unknown>((value, key) => (value as Record<string, unknown> | null)?.[key], record) ?? null;

/** Only what is different. When one side is deleted, that comes first. */
export function changedFields(
  entity: SyncedEntity,
  theirs: Readonly<Record<string, unknown>>,
  mine: Readonly<Record<string, unknown>>,
): ChangedField[] {
  const isDeleted = (record: Readonly<Record<string, unknown>>) => read(record, "deletedAt") !== null;
  const changed = FIELDS[entity]
    .map(({ path, label, kind }) => ({ path, label, kind, theirs: read(theirs, path), mine: read(mine, path) }))
    .filter((found) => JSON.stringify(found.theirs) !== JSON.stringify(found.mine));
  if (isDeleted(theirs) === isDeleted(mine)) return changed;
  const deleted = { theirs: isDeleted(theirs), mine: isDeleted(mine) };
  return [{ path: "deletedAt", label: "sync:field.record", kind: "deleted", ...deleted }, ...changed];
}
