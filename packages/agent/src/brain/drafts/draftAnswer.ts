import type { AnswerWords } from "../../answers/words";
import { acceptAnswer } from "../../guardrails/acceptAnswer";
import { runLookup } from "../../lookups/runLookup";
import type { AskRecords } from "../../records";
import type { AskAnswer, AskDraft } from "../../schemas";
import { findSubject } from "../findSubject";

type Said = {
  question: string;
  /** The part that names the bill, as plain text. */
  about: string;
};

/** Puts a form into the conversation, always in fixed words. They say that it still has to be saved. */
export function draftAnswer(
  draft: AskDraft,
  { question, about }: Said,
  records: AskRecords,
  { t }: AnswerWords,
): AskAnswer | null {
  if (draft.kind === "expense") {
    return acceptAnswer({ text: t("draft.expense"), records: [], draft, suggestions: [] }, { question, results: [] });
  }
  // It may be the amount of a bill that is there already. A second one would remind the family twice.
  const subject = findSubject(about, records);
  const found =
    subject && subject.bills.length > 0
      ? runLookup({ name: "list_bills", args: { search: subject.words } }, records)
      : null;
  const same =
    found?.ok && found.data.name === "list_bills" ? found.data.rows.find(({ status }) => status !== "paid") : undefined;
  const candidate = {
    text: same ? t("draft.billExists", { name: same.name }) : t("draft.bill"),
    records: same ? [{ entity: "billPeriods", id: same.id }] : [],
    draft,
    suggestions: [],
  };
  return acceptAnswer(candidate, { question, results: found?.ok ? [found.data] : [] });
}
