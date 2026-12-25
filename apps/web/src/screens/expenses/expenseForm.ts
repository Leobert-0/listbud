import {
  centavosSchema,
  type Expense,
  expenseInputSchema,
  type LocalDate,
  message,
  type PaymentMethod,
} from "@listbud/domain";
import { z } from "zod";

const { categoryId, spentOn, merchant, method, paidBy, note } = expenseInputSchema.shape;

/** What is on the screen. An empty category means that nothing was chosen yet. */
export const expenseFormSchema = (today: LocalDate) =>
  z.object({
    amountCentavos: centavosSchema.nullable().refine((amount) => (amount ?? 0) > 0, message("errors:amount.aboveZero")),
    categoryId,
    spentOn: spentOn.refine((date) => date <= today, message("errors:date.future")),
    merchant,
    method,
    paidBy,
    note,
  });
export type ExpenseFormInput = z.input<ReturnType<typeof expenseFormSchema>>;
export type ExpenseFormValues = z.output<ReturnType<typeof expenseFormSchema>>;

export type ExpenseDraft = { day: LocalDate; values: ExpenseFormInput };

type Defaults = { today: LocalDate; method: PaymentMethod; paidBy: string };

export function emptyExpenseForm({ today, method: lastMethod, paidBy: payer }: Defaults): ExpenseFormInput {
  return {
    amountCentavos: null,
    categoryId: "",
    spentOn: today,
    merchant: "",
    method: lastMethod,
    paidBy: payer,
    note: "",
  };
}

export function expenseFormOf(expense: Expense): ExpenseFormInput {
  return {
    amountCentavos: expense.amountCentavos,
    categoryId: expense.categoryId,
    spentOn: expense.spentOn,
    merchant: expense.merchant,
    method: expense.method,
    paidBy: expense.paidBy,
    note: expense.note,
  };
}
