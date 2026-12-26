import type { LookupResult } from "../lookups/runLookup";
import { type AskAnswer, askAnswerSchema } from "../schemas";
import { amountsAreGrounded, amountsFound, namesFound, typedAmounts, withoutNames } from "./amountCheck";

type Basis = {
  /** What the person typed. */
  question: string;
  results: readonly LookupResult[];
};

/**
 * The only way for an answer to reach a screen. Null when it has the wrong form or an amount from nowhere.
 * A record that no lookup returned is left out: it could not be opened.
 */
export function acceptAnswer(candidate: unknown, { question, results }: Basis): AskAnswer | null {
  const parsed = askAnswerSchema.safeParse(candidate);
  if (!parsed.success) return null;
  const { text, records, draft, suggestions } = parsed.data;
  const typed = typedAmounts(question);
  const allowed = new Set([...typed, ...amountsFound(results)]);
  const names = namesFound(results);
  if (![text, ...suggestions].every((words) => amountsAreGrounded(withoutNames(words, names), allowed))) return null;
  // A draft is what the person said, so an amount from their records does not belong in it.
  if (draft && draft.amountCentavos !== null && !typed.includes(draft.amountCentavos)) return null;
  const found = new Set(results.flatMap((result) => result.records.map(({ entity, id }) => `${entity}/${id}`)));
  return { ...parsed.data, records: records.filter(({ entity, id }) => found.has(`${entity}/${id}`)) };
}
