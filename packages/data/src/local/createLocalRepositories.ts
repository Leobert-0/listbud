import { createLocalBackups } from "../backups/repository";
import { createLocalBillPeriods, createLocalBills } from "../bills/repository";
import { createLocalBudgets } from "../budgets/repository";
import { createLocalCategories } from "../categories/repository";
import type { ListBudDb } from "../db";
import { createLocalConversations, createLocalReminders } from "../device/repositories";
import { createLocalExpenses } from "../expenses/repository";
import { createLocalHouseholds, createLocalMembers } from "../households/repository";
import { createLocalPayments } from "../payments/repository";
import { createLocalReceipts } from "../receipts/repository";
import type { Repositories } from "../repositories";
import { createLocalConflicts } from "../sync/conflicts";
import { createLocalTables } from "./localTables";

/** The records on this device. Every change of a synced record leaves an entry in the outbox. */
export function createLocalRepositories(db: ListBudDb): Repositories {
  const tables = createLocalTables(db);
  return {
    households: createLocalHouseholds(db),
    members: createLocalMembers(db),
    bills: createLocalBills(tables),
    billPeriods: createLocalBillPeriods(tables),
    payments: createLocalPayments(tables),
    expenses: createLocalExpenses(tables),
    receipts: createLocalReceipts(tables),
    categories: createLocalCategories(tables),
    budgets: createLocalBudgets(tables),
    reminders: createLocalReminders(db),
    conversations: createLocalConversations(db),
    conflicts: createLocalConflicts(db),
    backups: createLocalBackups(tables),
  };
}
