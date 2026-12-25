import { z } from "zod";
import { message } from "../message";
import { syncedFields } from "../synced";

/** Never rename one of these once data exists. Their names, icons and defaults are in @listbud/ledger. */
export const builtInCategoryIdSchema = z.enum([
  "electricity",
  "water",
  "internet",
  "mobile",
  "rent",
  "loan",
  "insurance",
  "subscription",
  "tuition",
  "groceries",
  "cooking-gas",
  "eating-out",
  "transport",
  "health",
  "home-supplies",
  "other",
]);
export type BuiltInCategoryId = z.infer<typeof builtInCategoryIdSchema>;

/** A built-in category, or the ID of a custom one. */
const categoryRequired = message("errors:category.required");
export const categoryIdSchema = z.union([builtInCategoryIdSchema, z.ulid(categoryRequired)], categoryRequired);

export const categoryKindSchema = z.enum(["bill", "expense"]);
export type CategoryKind = z.infer<typeof categoryKindSchema>;

const categoryNameSchema = z
  .string()
  .trim()
  .min(1, message("errors:name.required"))
  .max(40, message("errors:name.tooLong"));

export const customCategoryInputSchema = z.object({
  id: z.string().optional(), // present when editing
  name: categoryNameSchema,
  kind: categoryKindSchema,
  icon: z.string().min(1),
  hidden: z.boolean().default(false),
});
export const customCategorySchema = customCategoryInputSchema.extend({ id: z.ulid(), ...syncedFields });

/** What a household changed about a built-in category. */
export const categoryPreferenceInputSchema = z.object({
  builtInId: builtInCategoryIdSchema,
  hidden: z.boolean().default(false),
  renamedTo: categoryNameSchema.nullable().default(null),
});
export const categoryPreferenceSchema = categoryPreferenceInputSchema.extend(syncedFields);

export type CustomCategoryInput = z.infer<typeof customCategoryInputSchema>;
export type CustomCategory = z.infer<typeof customCategorySchema>;
export type CategoryPreferenceInput = z.infer<typeof categoryPreferenceInputSchema>;
export type CategoryPreference = z.infer<typeof categoryPreferenceSchema>;
