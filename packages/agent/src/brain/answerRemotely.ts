import { addDays, err, type LocalDate, ok, type Result } from "@listbud/domain";
import type { Language } from "@listbud/i18n";
import { firstDayOf, lastDayOf } from "@listbud/ledger";
import { plainAnswer } from "../answers/plainAnswer";
import type { AnswerWords } from "../answers/words";
import type { AskTurn } from "../conversation/askMachine";
import { acceptAnswer } from "../guardrails/acceptAnswer";
import { isSafeModelText } from "../guardrails/modelText";
import { type LookupResult, runLookup } from "../lookups/runLookup";
import type { AskCategory, AskRecords } from "../records";
import {
  type AskAnswer,
  type AskDraft,
  type AskToolCall,
  askReplySchema,
  type LookupName,
  MAX_EARLIER,
  MAX_ROUNDS,
} from "../schemas";
import { plain } from "../words";
import { draftAnswer } from "./drafts/draftAnswer";

type Round = { call: AskToolCall; result: LookupResult | { error: string } }[];
/** The whole question so far. The server remembers nothing of it. */
export type AskStep = {
  language: Language;
  question: string;
  earlier: Pick<AskTurn, "role" | "text">[];
  categories: AskCategory[];
  rounds: Round[];
};
/** One call of the Edge Function. What comes back is not trusted. */
export type CallAsk = (step: AskStep, signal: AbortSignal) => Promise<Result<unknown>>;

type Asked = { question: string; earlier: readonly AskTurn[] };
type Tools = { records: AskRecords; words: AnswerWords; callAsk: CallAsk; signal: AbortSignal };
/** `intent` is the last lookup, for the event. */
export type RemoteAnswer = { intent: LookupName | "draft" | "none"; answer: AskAnswer };

/**
 * Lets the model on the server answer. It asks for lookups, and this runs them on the records of this device, at most
 * four times. Only what those lookups found is sent. An answer that does not pass the checks is not shown: the last
 * lookup then speaks for itself, in fixed words. An error means that there is nothing to show at all.
 */
export async function answerRemotely(
  { question, earlier }: Asked,
  { records, words, callAsk, signal }: Tools,
): Promise<Result<RemoteAnswer>> {
  const rounds: Round[] = [];
  const results: LookupResult[] = [];
  const step = {
    language: words.language,
    question,
    earlier: earlier.slice(-MAX_EARLIER).map(({ role, text }) => ({ role, text })),
    categories: records.categories.map(({ id, kind, name }) => ({ id, kind, name })),
  };
  while (rounds.length <= MAX_ROUNDS) {
    const sent = await callAsk({ ...step, rounds: [...rounds] }, signal);
    if (!sent.ok) return sent;
    const reply = askReplySchema.safeParse(sent.data);
    if (!reply.success) break;
    if (reply.data.kind === "answer") {
      const calls = rounds.flatMap((round) => round.map(({ call }) => call));
      const answer = check(reply.data.answer, { question, results, records, words, calls });
      if (!answer) break;
      return ok({ intent: results.at(-1)?.name ?? (answer.draft ? "draft" : "none"), answer });
    }
    rounds.push(
      reply.data.calls.map((call) => {
        const found = runLookup(call, records);
        if (found.ok) results.push(found.data);
        // The model may try again in another way.
        return { call, result: found.ok ? found.data : { error: "There is no such category." } };
      }),
    );
  }
  const last = results.at(-1);
  if (last) return ok({ intent: last.name, answer: plainAnswer(last, words) });
  return err({ code: "invalid-data", messageKey: "errors:ask.failed", context: "[agent/answerRemotely]" });
}

type Basis = {
  question: string;
  results: readonly LookupResult[];
  calls: readonly AskToolCall[];
  records: AskRecords;
  words: AnswerWords;
};

function check(candidate: AskAnswer, { question, results, records, words, calls }: Basis): AskAnswer | null {
  if (!candidate.draft) {
    const { today } = records;
    const dates = [addDays(today, -1), today, addDays(today, 1), ...calls.flatMap(datesOf)];
    const isSafe = [candidate.text, ...candidate.suggestions].every((text) =>
      isSafeModelText(text, { question, results, dates }),
    );
    return isSafe ? acceptAnswer(candidate, { question, results }) : null;
  }
  const draft = withKnownCategory(candidate.draft, records.categories);
  const about = draft.kind === "bill" ? plain(draft.name) : "";
  return draftAnswer(draft, { question, about }, records, words);
}

function datesOf({ args }: AskToolCall): LocalDate[] {
  if ("month" in args) return [firstDayOf(args.month), lastDayOf(args.month)];
  return [args.from, args.to].filter((date) => date !== undefined);
}

/** The form asks for a category when this one is not there, or is one for the other kind of record. */
const withKnownCategory = (draft: AskDraft, categories: readonly AskCategory[]): AskDraft =>
  categories.some(({ id, kind }) => id === draft.categoryId && kind === draft.kind)
    ? draft
    : { ...draft, categoryId: "" };
