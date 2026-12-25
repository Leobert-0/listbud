import { z } from "zod";
import { billPeriodSchema, billSchema } from "../bill/schema";
import { budgetSchema } from "../budget/schema";
import { categoryPreferenceSchema, customCategorySchema } from "../category/schema";
import { expenseSchema } from "../expense/schema";
import { householdSchema, memberSchema } from "../household/schema";
import { paymentSchema } from "../payment/schema";
import { receiptSchema } from "../receipt/schema";
import { type AppErrorCode, err, ok, type Result } from "../result";
import { momentSchema } from "../synced";

/** Raise it when an older app could not read the file any more, and keep reading the older ones. */
export const BACKUP_VERSION = 1;

const recordsSchema = z.object({
  bills: billSchema.array(),
  billPeriods: billPeriodSchema.array(),
  payments: paymentSchema.array(),
  expenses: expenseSchema.array(),
  /** Without the photos. */
  receipts: receiptSchema.array(),
  customCategories: customCategorySchema.array(),
  categoryPreferences: categoryPreferenceSchema.array(),
  budgets: budgetSchema.array(),
});

export const backupSchema = z
  .object({
    app: z.literal("listbud"),
    version: z.literal(BACKUP_VERSION),
    createdAt: momentSchema,
    household: householdSchema,
    members: memberSchema.array().refine((members) => members.some(({ role }) => role === "owner")),
    records: recordsSchema,
  })
  .refine(({ household, members, records }) =>
    [members, ...Object.values(records)].flat().every(({ householdId }) => householdId === household.id),
  );

export type BackupRecords = z.infer<typeof recordsSchema>;
export type Backup = z.infer<typeof backupSchema>;

const versionSchema = z.object({ app: z.literal("listbud"), version: z.number().int() });

/** From the text of a file that a person chose, so it can be anything. */
export function parseBackup(text: string): Result<Backup> {
  const refuse = (reason: "invalid" | "newer", code: AppErrorCode = "invalid-data") =>
    err({ code, messageKey: `errors:backup.${reason}`, context: "[domain/parseBackup]" });
  let content: unknown;
  try {
    content = JSON.parse(text);
  } catch {
    return refuse("invalid");
  }
  const known = versionSchema.safeParse(content);
  if (!known.success) return refuse("invalid");
  if (known.data.version > BACKUP_VERSION) return refuse("newer");
  const backup = backupSchema.safeParse(content);
  return backup.success ? ok(backup.data) : refuse("invalid");
}
