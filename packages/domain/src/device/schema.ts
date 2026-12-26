import { z } from "zod";
import { entityNameSchema, momentSchema } from "../synced";

/** Records that stay on this device and are never synced. */

export const reminderInputSchema = z.object({
  billPeriodId: z.string(),
  daysBefore: z.number().int().min(0).max(30),
  fireAt: momentSchema,
});
export const reminderSchema = reminderInputSchema.extend({ id: z.number().int().positive() }); // Android wants a number

const recordRefSchema = z.object({ entity: entityNameSchema, id: z.string() });
export const conversationSchema = z.object({
  id: z.string(),
  turns: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      text: z.string(),
      records: z.array(recordRefSchema).default([]),
      draft: z.unknown().optional(), // @listbud/agent has its schema
      at: momentSchema,
    }),
  ),
});

/** A change that waits to be sent. Its ID is also the mutation ID. */
export const outboxEntrySchema = z.object({
  id: z.ulid(),
  entity: entityNameSchema,
  entityId: z.string(),
  op: z.enum(["insert", "update"]),
  createdAt: momentSchema,
  /** How often it was sent, whatever came of it. One that was never sent takes in the next edit. */
  attempts: z.number().int().nonnegative(),
  /** How often the server refused it. A lost connection does not count. */
  failures: z.number().int().nonnegative().default(0),
  /** After a refusal it waits until then. */
  retryAt: momentSchema.nullable().default(null),
  /** The translation key of the reason. */
  lastError: z.string().nullable().default(null),
});

/** Both versions of a record that changed in two places, so nothing is lost. */
export const syncConflictSchema = z.object({
  id: z.string(),
  entity: entityNameSchema,
  entityId: z.string(),
  mine: z.record(z.string(), z.unknown()),
  theirs: z.record(z.string(), z.unknown()),
  createdAt: momentSchema,
});

export type ReminderInput = z.infer<typeof reminderInputSchema>;
export type Reminder = z.infer<typeof reminderSchema>;
export type Conversation = z.infer<typeof conversationSchema>;
export type OutboxEntry = z.infer<typeof outboxEntrySchema>;
export type SyncConflict = z.infer<typeof syncConflictSchema>;
