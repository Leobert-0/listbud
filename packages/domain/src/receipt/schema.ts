import { z } from "zod";
import { momentSchema, syncedFields } from "../synced";

export const MAX_RECEIPTS_PER_RECORD = 5;

export const receiptLinkSchema = z.object({ entity: z.enum(["billPeriod", "payment", "expense"]), id: z.string() });
export type ReceiptLink = z.infer<typeof receiptLinkSchema>;

const pixelsSchema = z.number().int().positive().nullable().default(null);

/** The image itself is in the file store, under the receipt's ID. */
export const receiptInputSchema = z.object({
  id: z.string(), // the file is written first, so the ID exists before the record
  kind: z.enum(["bill", "payment", "purchase"]),
  linkedTo: receiptLinkSchema.nullable().default(null),
  mimeType: z.enum(["image/jpeg", "application/pdf"]),
  width: pixelsSchema,
  height: pixelsSchema,
  sizeBytes: z.number().int().positive(),
  capturedAt: momentSchema,
});
export const receiptSchema = receiptInputSchema.extend({
  uploadStatus: z.enum(["local", "uploaded"]),
  remotePath: z.string().nullable().default(null),
  ...syncedFields,
});

export type ReceiptInput = z.infer<typeof receiptInputSchema>;
export type Receipt = z.infer<typeof receiptSchema>;
