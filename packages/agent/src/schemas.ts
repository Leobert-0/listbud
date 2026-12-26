import { entityNameSchema, localDateSchema, monthSchema } from "@listbud/domain";
import { z } from "zod";

/** A record that an answer is based on. The same names as in a saved conversation. */
export const recordRefSchema = z.object({
  entity: entityNameSchema.extract(["bills", "billPeriods", "payments", "expenses", "receipts"]),
  id: z.string(),
});
export type RecordRef = z.infer<typeof recordRefSchema>;

/** What may be asked for. The Edge Function gives the same list to the model. */
export const askToolCallSchema = z.discriminatedUnion("name", [
  z.object({
    name: z.literal("list_bills"),
    args: z.object({
      status: z.enum(["upcoming", "due-soon", "overdue", "paid"]).optional(),
      search: z.string().optional(),
      from: localDateSchema.optional(),
      to: localDateSchema.optional(),
    }),
  }),
  z.object({
    name: z.literal("get_spending"),
    args: z.object({
      from: localDateSchema,
      to: localDateSchema,
      categoryId: z.string().optional(),
      groupBy: z.enum(["none", "category", "month"]).default("none"),
    }),
  }),
  z.object({ name: z.literal("get_budget"), args: z.object({ month: monthSchema }) }),
  z.object({
    name: z.literal("find_expenses"),
    args: z.object({
      search: z.string(),
      from: localDateSchema.optional(),
      to: localDateSchema.optional(),
    }),
  }),
]);
export type AskToolCall = z.infer<typeof askToolCallSchema>;
export type LookupName = AskToolCall["name"];
export type LookupArgs<Name extends LookupName> = Extract<AskToolCall, { name: Name }>["args"];

export const askDraftSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("bill"),
    // Empty when the person did not say it. The form asks for it.
    name: z.string(),
    categoryId: z.string(),
    amountCentavos: z.number().int().positive().nullable(),
    dueOn: localDateSchema.nullable(),
  }),
  z.object({
    kind: z.literal("expense"),
    merchant: z.string(),
    categoryId: z.string(),
    amountCentavos: z.number().int().positive().nullable(),
    spentOn: localDateSchema.nullable(),
  }),
]);
export type AskDraft = z.infer<typeof askDraftSchema>;

export const askAnswerSchema = z.object({
  text: z.string().min(1).max(600),
  records: z.array(recordRefSchema).max(10), // what the answer is based on; shown as rows that open
  draft: askDraftSchema.nullable(), // shown as a form; nothing is saved until the person taps Save
  suggestions: z.array(z.string()).max(3),
});
export type AskAnswer = z.infer<typeof askAnswerSchema>;
