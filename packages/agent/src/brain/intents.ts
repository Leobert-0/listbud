import { monthOf } from "@listbud/ledger";
import {
  amountDueAnswer,
  dueBetweenAnswer,
  dueDateAnswer,
  dueNextAnswer,
  lastPaidAnswer,
  overdueAnswer,
  receiptAnswer,
  toPayAnswer,
} from "../answers/billAnswers";
import { budgetAnswer, lastBoughtAnswer, spentAnswer } from "../answers/moneyAnswers";
import type { AnswerWords } from "../answers/words";
import type { LookupResult } from "../lookups/runLookup";
import type { AskAnswer, AskToolCall, LookupArgs, LookupName } from "../schemas";
import type { DateRange, FoundDates } from "./datePhrases";
import { wholeMonth } from "./datePhrases";
import type { Subject } from "./findSubject";

/** What the rules can recognise. Only this name goes into an event, never the question. */
export type AskIntent = QuestionIntent | "add-bill" | "add-expense";

export type QuestionIntent =
  | "due-next"
  | "due-between"
  | "due-date"
  | "overdue"
  | "amount-due"
  | "to-pay"
  | "spent"
  | "spent-category"
  | "budget-left"
  | "last-paid"
  | "last-bought"
  | "find-receipt";

export type Understood = { subject: Subject | null; dates: FoundDates | null; words: AnswerWords };
export type Plan = { call: AskToolCall; say: (result: LookupResult) => AskAnswer };

type Found<Name extends LookupName> = Extract<LookupResult, { name: Name }>;

/** Keeps a lookup and the template for its result together. */
function plan<Name extends LookupName>(
  name: Name,
  args: LookupArgs<Name>,
  say: (found: Found<Name>) => AskAnswer,
): Plan {
  return {
    call: { name, args } as AskToolCall,
    say: (result) => say(result as Found<Name>), // the result of this very call
  };
}

const monthOfRange = ({ from, to }: DateRange) => {
  const month = monthOf(from);
  const whole = wholeMonth(month);
  return whole.from === from && whole.to === to ? month : null;
};
const searchOf = (subject: Subject | null) => ({ ...(subject && { search: subject.words }) });

export const intents: Record<QuestionIntent, (understood: Understood) => Plan> = {
  "due-next": ({ words }) => plan("list_bills", {}, (found) => dueNextAnswer(found, words)),

  "due-between": ({ dates, words }) => {
    const range = dates?.range("around") ?? wholeMonth(monthOf(words.today));
    return plan("list_bills", range, (found) => dueBetweenAnswer(found, range, words));
  },

  "due-date": ({ subject, words }) => plan("list_bills", searchOf(subject), (found) => dueDateAnswer(found, words)),

  overdue: ({ words }) => plan("list_bills", { status: "overdue" }, (found) => overdueAnswer(found, words)),

  "amount-due": ({ subject, dates, words }) =>
    plan("list_bills", { ...searchOf(subject), ...dates?.range("around") }, (found) => amountDueAnswer(found, words)),

  /** Up to the end of this month it includes what is overdue, as on Bills. */
  "to-pay": ({ dates, words }) => {
    const range = dates?.range("around") ?? wholeMonth(monthOf(words.today));
    const month = monthOfRange(range);
    if (month === null) return plan("list_bills", range, (found) => dueBetweenAnswer(found, range, words));
    const args = month === monthOf(words.today) ? { to: range.to } : range;
    return plan("list_bills", args, (found) => toPayAnswer(found, month, words));
  },

  spent: ({ dates, words }) => {
    const range = dates?.range("back") ?? wholeMonth(monthOf(words.today));
    return plan("get_spending", { ...range, groupBy: "none" }, (found) => spentAnswer(found, words));
  },

  "spent-category": ({ subject, dates, words }) => {
    const range = dates?.range("back") ?? wholeMonth(monthOf(words.today));
    const categoryId = subject?.category?.id;
    return plan("get_spending", { ...range, groupBy: "none", ...(categoryId && { categoryId }) }, (found) =>
      spentAnswer(found, words),
    );
  },

  "budget-left": ({ subject, dates, words }) =>
    plan("get_budget", { month: monthOf(dates?.range("around").from ?? words.today) }, (found) =>
      budgetAnswer(found, subject?.category ?? null, words),
    ),

  "last-paid": ({ subject, words }) => plan("list_bills", searchOf(subject), (found) => lastPaidAnswer(found, words)),

  "last-bought": ({ subject, words }) =>
    plan("find_expenses", { search: subject?.words ?? "" }, (found) => lastBoughtAnswer(found, words)),

  "find-receipt": ({ subject, words }) => plan("list_bills", searchOf(subject), (found) => receiptAnswer(found, words)),
};
