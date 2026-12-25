import { monthSchema } from "@listbud/domain";
import { z } from "zod";

/** Without a month, the current one shows. So does a month that cannot be opened. */
export const reportsSearchSchema = z.object({ month: monthSchema.optional().catch(undefined) });
export type ReportsSearch = z.infer<typeof reportsSearchSchema>;

/** Six months, unless it says twelve. */
export const trendSearchSchema = reportsSearchSchema.extend({
  months: z.literal(12).optional().catch(undefined),
});
export type TrendSearch = z.infer<typeof trendSearchSchema>;
