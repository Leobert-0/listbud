import type { ExpenseFilter } from "@listbud/data";
import { addMonths, type LocalDate, localDateSchema } from "@listbud/domain";
import { firstDayOf, lastDayOf, monthOf } from "@listbud/ledger";
import { z } from "zod";

export const presets = ["this-month", "last-month"] as const;
export type Preset = (typeof presets)[number];

/** Without anything, every expense shows. A part that makes no sense is left out. */
export const expensesSearchSchema = z.object({
  q: z.string().optional().catch(undefined),
  /** A name and not two dates, so that "this month" is still right next month. */
  period: z.enum(presets).optional().catch(undefined),
  from: localDateSchema.optional().catch(undefined),
  to: localDateSchema.optional().catch(undefined),
  category: z.string().optional().catch(undefined),
});
export type ExpensesSearch = z.infer<typeof expensesSearchSchema>;

export function filterOf({ q, period, from, to, category }: ExpensesSearch, today: LocalDate): ExpenseFilter {
  const month = monthOf(period === "last-month" ? addMonths(today, -1) : today);
  const range = period
    ? { from: firstDayOf(month), to: lastDayOf(month) }
    : { ...(from && { from }), ...(to && { to }) };
  return { ...range, ...(category && { categoryId: category }), ...(q && { search: q }) };
}
