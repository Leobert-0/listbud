import { z } from "zod";

/**
 * What the app and this function say to each other. The lookups and the answer are the same as in
 * packages/agent/src/schemas.ts. Deno cannot import that package, so supabase/tests/ask.test.ts compares the two.
 */
const localDate = z.iso.date();
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

const listBills = z.object({
  status: z.enum(["upcoming", "due-soon", "overdue", "paid"]).optional(),
  search: z.string().optional(),
  from: localDate.optional(),
  to: localDate.optional(),
});
const getSpending = z.object({
  from: localDate,
  to: localDate,
  categoryId: z.string().optional(),
  groupBy: z.enum(["none", "category", "month"]).default("none"),
});
const getBudget = z.object({ month });
const findExpenses = z.object({ search: z.string(), from: localDate.optional(), to: localDate.optional() });

export const askToolCallSchema = z.discriminatedUnion("name", [
  z.object({ name: z.literal("list_bills"), args: listBills }),
  z.object({ name: z.literal("get_spending"), args: getSpending }),
  z.object({ name: z.literal("get_budget"), args: getBudget }),
  z.object({ name: z.literal("find_expenses"), args: findExpenses }),
]);

const draft = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("bill"),
    name: z.string(),
    categoryId: z.string(),
    amountCentavos: z.number().int().positive().nullable(),
    dueOn: localDate.nullable(),
  }),
  z.object({
    kind: z.literal("expense"),
    merchant: z.string(),
    categoryId: z.string(),
    amountCentavos: z.number().int().positive().nullable(),
    spentOn: localDate.nullable(),
  }),
]);
export const askAnswerSchema = z.object({
  text: z.string().min(1).max(600),
  records: z
    .array(z.object({ entity: z.enum(["bills", "billPeriods", "payments", "expenses", "receipts"]), id: z.string() }))
    .max(10),
  draft: draft.nullable(),
  suggestions: z.array(z.string()).max(3),
});

/** After this many rounds of lookups the model has to answer. One question is at most one call more. */
export const MAX_ROUNDS = 4;
export const MAX_CALLS = 4;
export const MAX_EARLIER = 10;

export const askRequestSchema = z.object({
  language: z.enum(["en", "fil"]),
  question: z.string().trim().min(1).max(500),
  /** What was said before, the oldest first. */
  earlier: z.array(z.object({ role: z.enum(["user", "assistant"]), text: z.string().max(1000) })).max(MAX_EARLIER),
  /** The model needs their IDs for a lookup and for a draft. */
  categories: z
    .array(z.object({ id: z.string().max(40), kind: z.enum(["bill", "expense"]), name: z.string().max(80) }))
    .max(200),
  /** The lookups of this question so far, each with what the device found. */
  rounds: z
    .array(
      z
        .array(z.object({ call: askToolCallSchema, result: z.unknown() }))
        .min(1)
        .max(MAX_CALLS),
    )
    .max(MAX_ROUNDS),
});
export type AskRequest = z.infer<typeof askRequestSchema>;

export const askReplySchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("lookups"), calls: z.array(askToolCallSchema).min(1).max(MAX_CALLS) }),
  z.object({ kind: z.literal("answer"), answer: askAnswerSchema }),
]);

const tool = (name: string, description: string, input: z.ZodType) => ({
  name,
  description,
  input: z.toJSONSchema(input, { io: "input" }),
});
/** What the model may ask the device for. The app runs them on its own records, and none of them can change one. */
export const lookups = [
  tool(
    "list_bills",
    "Bills by due date, with their status, amount, what is left to pay and the last payment. Totals are about every bill that fits. `search` takes a company, a bill or a category.",
    listBills,
  ),
  tool(
    "get_spending",
    "What was spent in a range of days, bills and expenses together, as a total or for each category or month.",
    getSpending,
  ),
  tool("get_budget", "The budgets of one month: the limit, what is spent and what is left.", getBudget),
  tool("find_expenses", "The latest expenses that fit a shop, a note or a category.", findExpenses),
];
export type Lookup = (typeof lookups)[number];
export const answerJsonSchema = z.toJSONSchema(askAnswerSchema, { io: "input" });
