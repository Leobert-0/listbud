import { z } from "zod";
import { message } from "../message";
import { momentSchema } from "../synced";

export const roleSchema = z.enum(["owner", "member", "viewer"]);
export type Role = z.infer<typeof roleSchema>;

const nameSchema = z.string().trim().min(1, message("errors:name.required")).max(80, message("errors:name.tooLong"));

/** What the setup form produces. */
export const householdInputSchema = z.object({ name: nameSchema, displayName: nameSchema });

export const householdSchema = z.object({
  id: z.string(),
  name: nameSchema,
  currency: z.literal("PHP"),
  createdBy: z.string().nullable().default(null), // null until someone signs in
});

export const memberSchema = z.object({
  householdId: z.string(),
  userId: z.string(),
  displayName: nameSchema,
  role: roleSchema,
  joinedAt: momentSchema,
});

export type HouseholdInput = z.infer<typeof householdInputSchema>;
export type Household = z.infer<typeof householdSchema>;
export type Member = z.infer<typeof memberSchema>;
