import type { SampleSeed } from "@listbud/mocks";
import { createSampleBackups } from "../backups/sampleRepository";
import { createSampleBillPeriods, createSampleBills } from "../bills/sampleRepository";
import { createSampleBudgets } from "../budgets/sampleRepository";
import { createSampleCategories } from "../categories/sampleRepository";
import { createSampleConflicts, createSampleConversations, createSampleReminders } from "../device/sampleRepositories";
import { createSampleExpenses } from "../expenses/sampleRepository";
import { createSampleHouseholds, createSampleMembers } from "../households/sampleRepository";
import { createSamplePayments } from "../payments/sampleRepository";
import { createSampleReceipts } from "../receipts/sampleRepository";
import type { Repositories } from "../repositories";
import { createSampleStore } from "./sampleStore";
import { randomDelay, withDelay } from "./withDelay";

/** The invented Reyes household in memory. Every call waits a little, so loading states can be seen. */
export function createSampleRepositories(seed: SampleSeed, wait: () => Promise<void> = randomDelay): Repositories {
  const store = createSampleStore(seed);
  return {
    households: withDelay(createSampleHouseholds(store), wait),
    members: withDelay(createSampleMembers(store), wait),
    bills: withDelay(createSampleBills(store), wait),
    billPeriods: withDelay(createSampleBillPeriods(store), wait),
    payments: withDelay(createSamplePayments(store), wait),
    expenses: withDelay(createSampleExpenses(store), wait),
    receipts: withDelay(createSampleReceipts(store), wait),
    categories: withDelay(createSampleCategories(store), wait),
    budgets: withDelay(createSampleBudgets(store), wait),
    reminders: withDelay(createSampleReminders(), wait),
    conversations: withDelay(createSampleConversations(), wait),
    conflicts: withDelay(createSampleConflicts(store), wait),
    backups: withDelay(createSampleBackups(store), wait),
  };
}
