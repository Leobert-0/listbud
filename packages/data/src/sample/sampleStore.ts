import {
  billPeriodSchema,
  billSchema,
  budgetSchema,
  type CategoryPreference,
  customCategorySchema,
  expenseSchema,
  type Household,
  type Member,
  paymentSchema,
  receiptSchema,
} from "@listbud/domain";
import { createSampleHousehold, type SampleSeed } from "@listbud/mocks";
import { createSampleTable } from "./sampleTable";

export type SampleStore = ReturnType<typeof createSampleStore>;

/** Everything the sample repositories share. Reloading the page brings the original household back. */
export function createSampleStore(seed: SampleSeed) {
  const sample = createSampleHousehold(seed);
  const current: { household: Household; members: Member[] } = { household: sample.household, members: sample.members };
  const householdId = () => current.household.id;
  return {
    current,
    conflicts: new Map(sample.conflicts.map((conflict) => [conflict.id, conflict])),
    preferences: new Map<string, CategoryPreference>(),
    bills: createSampleTable({ name: "bills", schema: billSchema, rows: sample.bills, householdId }),
    billPeriods: createSampleTable({
      name: "billPeriods",
      schema: billPeriodSchema,
      rows: sample.billPeriods,
      householdId,
    }),
    payments: createSampleTable({ name: "payments", schema: paymentSchema, rows: sample.payments, householdId }),
    expenses: createSampleTable({ name: "expenses", schema: expenseSchema, rows: sample.expenses, householdId }),
    receipts: createSampleTable({ name: "receipts", schema: receiptSchema, rows: sample.receipts, householdId }),
    budgets: createSampleTable({ name: "budgets", schema: budgetSchema, rows: sample.budgets, householdId }),
    customCategories: createSampleTable({
      name: "customCategories",
      schema: customCategorySchema,
      rows: [],
      householdId,
    }),
  };
}
