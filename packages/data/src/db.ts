import type {
  Bill,
  BillPeriod,
  Budget,
  CategoryPreference,
  Conversation,
  CustomCategory,
  Expense,
  Household,
  Member,
  OutboxEntry,
  Payment,
  Receipt,
  Reminder,
  SyncConflict,
} from "@listbud/domain";
import Dexie, { type Table } from "dexie";

/** Only a browser keeps receipt images here. On Android they are files. */
export type StoredFile = { id: string; blob: Blob };
/** Small facts about this device, such as which household is open. */
export type SyncStateRow = { key: string; value: string };

/** Every ID is made by the app and never by the database, so Dexie's EntityTable is not used: it makes the ID optional. */
export type ListBudDb = Dexie & {
  households: Table<Household, string>;
  members: Table<Member, [householdId: string, userId: string]>;
  bills: Table<Bill, string>;
  billPeriods: Table<BillPeriod, string>;
  payments: Table<Payment, string>;
  expenses: Table<Expense, string>;
  receipts: Table<Receipt, string>;
  customCategories: Table<CustomCategory, string>;
  categoryPreferences: Table<CategoryPreference, [householdId: string, builtInId: string]>;
  budgets: Table<Budget, string>;
  files: Table<StoredFile, string>;
  reminders: Table<Reminder, number>;
  conversations: Table<Conversation, string>;
  outbox: Table<OutboxEntry, string>;
  conflicts: Table<SyncConflict, string>;
  syncState: Table<SyncStateRow, string>;
};

export function openDb(name = "listbud"): ListBudDb {
  const db = new Dexie(name) as ListBudDb;
  // List only the fields you query by. Everything else is stored without being indexed.
  // Once a version has shipped, never edit it: add db.version(n).
  db.version(1).stores({
    households: "id",
    members: "[householdId+userId], householdId",
    bills: "id, householdId",
    billPeriods: "id, billId, [householdId+dueOn]",
    payments: "id, billPeriodId, [householdId+paidOn]",
    expenses: "id, [householdId+spentOn]",
    receipts: "id, householdId, uploadStatus",
    customCategories: "id, householdId",
    categoryPreferences: "[householdId+builtInId], householdId",
    budgets: "id, householdId",
    files: "id",
    reminders: "id, fireAt",
    conversations: "id",
    outbox: "id, [entity+entityId], createdAt",
    conflicts: "id, createdAt",
    syncState: "key",
  });
  return db;
}
