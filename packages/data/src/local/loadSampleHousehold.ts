import { createSampleHousehold, type SampleSeed } from "@listbud/mocks";
import type { ListBudDb } from "../db";
import { setHouseholdId } from "./currentHousehold";

/** Puts the invented Reyes household on this device, for tests and development. Nothing goes to the outbox. */
export async function loadSampleHousehold(db: ListBudDb, seed: SampleSeed): Promise<void> {
  const sample = createSampleHousehold(seed);
  await db.transaction("rw", db.tables, async () => {
    await db.households.put(sample.household);
    await db.members.bulkPut(sample.members);
    await db.bills.bulkPut(sample.bills);
    await db.billPeriods.bulkPut(sample.billPeriods);
    await db.payments.bulkPut(sample.payments);
    await db.expenses.bulkPut(sample.expenses);
    await db.receipts.bulkPut(sample.receipts);
    await db.budgets.bulkPut(sample.budgets);
    await db.conflicts.bulkPut(sample.conflicts);
    await setHouseholdId(db, sample.household.id);
  });
}
