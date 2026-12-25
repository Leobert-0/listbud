import {
  type Bill,
  type BillPeriod,
  type Budget,
  billPeriodSchema,
  billSchema,
  budgetSchema,
  type CustomCategory,
  customCategorySchema,
  type Expense,
  expenseSchema,
  type Payment,
  paymentSchema,
  type Receipt,
  receiptSchema,
} from "@listbud/domain";
import type { ListBudDb } from "../db";
import { createLocalTable } from "./localTable";

export type LocalTables = ReturnType<typeof createLocalTables>;

/** Everything the local repositories share. */
export function createLocalTables(db: ListBudDb) {
  return {
    db,
    bills: createLocalTable<Bill>({ db, table: db.bills, entity: "bills", schema: billSchema }),
    billPeriods: createLocalTable<BillPeriod>({
      db,
      table: db.billPeriods,
      entity: "billPeriods",
      schema: billPeriodSchema,
      dateField: "dueOn",
    }),
    payments: createLocalTable<Payment>({
      db,
      table: db.payments,
      entity: "payments",
      schema: paymentSchema,
      dateField: "paidOn",
    }),
    expenses: createLocalTable<Expense>({
      db,
      table: db.expenses,
      entity: "expenses",
      schema: expenseSchema,
      dateField: "spentOn",
    }),
    receipts: createLocalTable<Receipt>({ db, table: db.receipts, entity: "receipts", schema: receiptSchema }),
    budgets: createLocalTable<Budget>({ db, table: db.budgets, entity: "budgets", schema: budgetSchema }),
    customCategories: createLocalTable<CustomCategory>({
      db,
      table: db.customCategories,
      entity: "customCategories",
      schema: customCategorySchema,
    }),
  };
}
