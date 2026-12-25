import { localDateSchema } from "@listbud/domain";
import { z } from "zod";

/** Which due date of the bill to show. Without one, the oldest unpaid one. */
export const billSearchSchema = z.object({ due: localDateSchema.optional().catch(undefined) });
