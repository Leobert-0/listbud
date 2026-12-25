import { z } from "zod";
import { categoryIdSchema } from "../category/schema";
import { monthSchema } from "../dates";
import { message } from "../message";
import { centavosSchema } from "../money";
import { syncedFields } from "../synced";

/** Applies from its month until a later budget for the same category replaces it. */
export const budgetInputSchema = z.object({
  id: z.string().optional(), // present when editing
  categoryId: categoryIdSchema.nullable(), // null for all spending together
  fromMonth: monthSchema,
  amountCentavos: centavosSchema.positive(message("errors:amount.aboveZero")),
});
export const budgetSchema = budgetInputSchema.extend({ id: z.string(), ...syncedFields });

export type BudgetInput = z.infer<typeof budgetInputSchema>;
export type Budget = z.infer<typeof budgetSchema>;
