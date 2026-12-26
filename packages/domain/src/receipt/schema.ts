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
  /** Only on this device: "local" while it still has to send the photo. */
  uploadStatus: z.enum(["local", "uploaded"]),
  ...syncedFields,
});

export type ReceiptInput = z.infer<typeof receiptInputSchema>;
export type Receipt = z.infer<typeof receiptSchema>;

const KINDS = { billPeriod: "bill", payment: "payment", expense: "purchase" } as const;

/** What the photo is of. One that is saved for later counts as a purchase, which most receipts are. */
export const receiptKindOf = (link: ReceiptLink | null): Receipt["kind"] => (link ? KINDS[link.entity] : "purchase");
