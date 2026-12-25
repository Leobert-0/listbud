import { z } from "zod";
import { localDateSchema } from "../dates";
import { message } from "../message";
import { centavosSchema } from "../money";
import { syncedFields } from "../synced";

export const paymentMethodSchema = z.enum(["cash", "gcash", "maya", "bank", "card", "other"]);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

/** What the form produces. Several payments can cover one bill period. */
export const paymentInputSchema = z.object({
  id: z.string().optional(), // present when editing
  billPeriodId: z.string().min(1),
  amountCentavos: centavosSchema.positive(message("errors:amount.aboveZero")),
  paidOn: localDateSchema,
  method: paymentMethodSchema.default("cash"),
  paidBy: z.string().nullable().default(null),
  reference: z.string().trim().max(80).nullable().default(null),
  note: z.string().trim().max(500).default(""),
});
export const paymentSchema = paymentInputSchema.extend({ id: z.string(), ...syncedFields });

export type PaymentInput = z.infer<typeof paymentInputSchema>;
export type Payment = z.infer<typeof paymentSchema>;
