import type { AnswerWords } from "../answers/words";
import { acceptAnswer } from "../guardrails/acceptAnswer";
import { runLookup } from "../lookups/runLookup";
import type { AskRecords } from "../records";
import type { AskAnswer } from "../schemas";
import { hasWords, plain } from "../words";
import { findDates } from "./datePhrases";
import { findSubject, type Subject } from "./findSubject";
import { type AskIntent, intents } from "./intents";
import { rules } from "./rules";
import { smallWords } from "./smallWords";

type Rule = (typeof rules)[number];
export type LocalAnswer = { intent: AskIntent; answer: AskAnswer };

/**
 * Answers a question with fixed rules, without a connection. Null when it is not one of the questions it knows.
 * One word that it does not know is enough for that: a wrong answer about money is worse than none.
 */
export function answerLocally(question: string, records: AskRecords, words: AnswerWords): LocalAnswer | null {
  const text = plain(question);
  const dates = findDates(text, records.today);
  const withoutDates = without(text, dates ? [dates.words] : []);
  const subject = findSubject(withoutDates, records);
  const rest = without(withoutDates, subject ? [subject.words] : []);
  const rule = rules.find((candidate) => fits(candidate, rest, subject, dates !== null));
  if (!rule) return null;
  const { call, say } = intents[rule.intent]({ subject, dates, words });
  const result = runLookup(call, records);
  if (!result.ok) return null;
  const answer = acceptAnswer(say(result.data), { question, results: [result.data] });
  return answer && { intent: rule.intent, answer };
}

function fits(rule: Rule, rest: string, subject: Subject | null, hasDates: boolean): boolean {
  if (rule.dates !== undefined && (rule.dates === "needed") !== hasDates) return false;
  if (!isAbout(rule.about, subject)) return false;
  if (!rule.lines.some((line) => line.every((group) => group.split("|").some((word) => hasWords(rest, word))))) {
    return false;
  }
  const known = [...rule.lines.flat(), rule.also ?? ""].flatMap((group) => group.split("|"));
  return without(rest, known)
    .split(" ")
    .every((word) => word === "" || word === GAP || smallWords.has(word));
}

function isAbout(about: Rule["about"], subject: Subject | null): boolean {
  if (about === "none") return subject === null;
  if (!subject) return false;
  if (about === "bill") return subject.bills.length > 0 || subject.category?.kind === "bill";
  if (about === "expense") return subject.category?.kind === "expense";
  return subject.category !== null;
}

/** Keeps the words on both sides apart. It is not in plain text. */
const GAP = "|";

/** Takes these words out, the longest first. Plain text has nothing that means more in a pattern. */
function without(text: string, phrases: readonly string[]): string {
  const longestFirst = phrases.filter((phrase) => phrase !== "").sort((a, b) => b.length - a.length);
  return longestFirst.reduce((rest, phrase) => rest.replace(new RegExp(`(?<![^ ])${phrase}(?![^ ])`, "g"), GAP), text);
}
