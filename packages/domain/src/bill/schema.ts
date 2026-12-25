import { z } from "zod";
import { categoryIdSchema } from "../category/schema";
import { localDateSchema } from "../dates";
import { message } from "../message";
import { centavosSchema } from "../money";
import { syncedFields } from "../synced";

export const frequencySchema = z.enum(["once", "weekly", "monthly", "quarterly", "yearly"]);
export type Frequency = z.infer<typeof frequencySchema>;

export const recurrenceSchema = z.object({
  frequency: frequencySchema,
  firstDueOn: localDateSchema,
  lastDueOn: localDateSchema.nullable().default(null), // set when the bill ends
});
export type Recurrence = z.infer<typeof recurrenceSchema>;

export const ACCOUNT_LABEL_MAX = 40;
export const BILL_NOTES_MAX = 500;

/** What the form produces. */
export const billInputSchema = z.object({
  id: z.string().optional(), // present when editing
  name: z.string().trim().min(1, message("errors:name.required")).max(80, message("errors:name.tooLong")),
  provider: z.string().trim().max(80).nullable().default(null),
  categoryId: categoryIdSchema,
  /** Null when the amount changes every time. */
  defaultAmountCentavos: centavosSchema.positive(message("errors:amount.aboveZero")).nullable().default(null),
  recurrence: recurrenceSchema,
  reminderDays: z.array(z.number().int().min(0).max(30)).default([]),
  /** A short name such as "ending 4417", never a full account number. */
  accountLabel: z.string().trim().max(ACCOUNT_LABEL_MAX).nullable().default(null),
  notes: z.string().trim().max(BILL_NOTES_MAX).default(""),
});
export const billSchema = billInputSchema.extend({ id: z.string(), ...syncedFields });

export const usageSchema = z.object({ quantity: z.number().nonnegative(), unit: z.enum(["kWh", "m³"]) });
export type Usage = z.infer<typeof usageSchema>;

/** One occurrence of a bill. Its status is worked out, never stored. */
export const billPeriodSchema = z
  .object({
    id: z.string(),
    billId: z.string(),
    dueOn: localDateSchema,
    amountCentavos: centavosSchema.nullable(), // null until the bill arrives
    usage: usageSchema.nullable().default(null),
    ...syncedFields,
  })
  .refine(({ id, billId, dueOn }) => id === `${billId}_${dueOn}`, {
    error: "The ID must come from the bill and the due date",
    path: ["id"],
  });

export type BillInput = z.infer<typeof billInputSchema>;
export type Bill = z.infer<typeof billSchema>;
export type BillPeriod = z.infer<typeof billPeriodSchema>;
