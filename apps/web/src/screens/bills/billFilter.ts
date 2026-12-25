import { z } from "zod";

export const billFilters = ["all", "overdue", "due-soon", "paid"] as const;
export type BillFilter = (typeof billFilters)[number];

/** Without a status, every bill shows. A link with an unknown one shows every bill too. */
export const billsSearchSchema = z.object({
  status: z.enum(billFilters).exclude(["all"]).optional().catch(undefined),
});
