import { z } from "zod";

export const receiptFilters = ["all", "unlinked", "billPeriod", "payment", "expense"] as const;
export type ReceiptChoice = (typeof receiptFilters)[number];

/** Without a filter, every receipt shows. A link with an unknown one shows every receipt too. */
export const receiptsSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  show: z.enum(receiptFilters).exclude(["all"]).optional().catch(undefined),
});
export type ReceiptsSearch = z.infer<typeof receiptsSearchSchema>;
