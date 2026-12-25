import { z } from "zod";

export const momentSchema = z.iso.datetime({ offset: true });

/** These four fields exist on every record that is synced. */
export const syncedFields = {
  householdId: z.string(),
  rev: z.number().int().nonnegative(), // 0 until the server has seen it
  updatedAt: momentSchema,
  deletedAt: momentSchema.nullable(),
};

export const entityNameSchema = z.enum([
  "households",
  "bills",
  "billPeriods",
  "payments",
  "expenses",
  "receipts",
  "customCategories",
  "categoryPreferences",
  "budgets",
]);
export type EntityName = z.infer<typeof entityNameSchema>;
