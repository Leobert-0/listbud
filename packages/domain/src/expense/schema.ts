import { z } from "zod";
import { categoryIdSchema } from "../category/schema";
import { localDateSchema } from "../dates";
import { message } from "../message";
import { centavosSchema } from "../money";
import { paymentMethodSchema } from "../payment/schema";
import { syncedFields } from "../synced";

export const MERCHANT_MAX = 80;
export const EXPENSE_NOTE_MAX = 500;

/** What the form produces. */
export const expenseInputSchema = z.object({
  id: z.string().optional(), // present when editing
  amountCentavos: centavosSchema.positive(message("errors:amount.aboveZero")),
  categoryId: categoryIdSchema,
  spentOn: localDateSchema,
  merchant: z.string().trim().max(MERCHANT_MAX).default(""),
  method: paymentMethodSchema.default("cash"),
  paidBy: z.string().nullable().default(null),
  note: z.string().trim().max(EXPENSE_NOTE_MAX).default(""),
});
export const expenseSchema = expenseInputSchema.extend({ id: z.string(), ...syncedFields });

export type ExpenseInput = z.infer<typeof expenseInputSchema>;
export type Expense = z.infer<typeof expenseSchema>;
