import type { AnswerWords } from "../../answers/words";
import { acceptAnswer } from "../../guardrails/acceptAnswer";
import { runLookup } from "../../lookups/runLookup";
import type { AskRecords } from "../../records";
import type { AskDraft } from "../../schemas";
import { hasWords, plain } from "../../words";
import type { LocalAnswer } from "../answerLocally";
import { findSubject } from "../findSubject";
import { billNameIn, categoryIn, companyIn, shopIn } from "./findNames";
import { takeAmount } from "./takeAmount";
import { takeDay } from "./takeDay";

const list = (words: string) => words.split(" ");
const BOUGHT = list("bought purchased bumili binili nakabili ibinili");
const SPENT = list("spent paid gumastos ginastos nagastos nagbayad binayaran ibinayad");
const ADD = list("add record log idagdag magdagdag dagdagan itala ilista ilagay");
const BILL = list("bill bills bayarin bayaran bayad due");
const EXPENSE = list("expense gastos gastusin");
/** "Did we buy", "kailan" and "ano" ask for something. "My bill is 500" does not, so "is" counts only in front. */
const ASKS = list(
  "how what when where which who why magkano kailan kelan ano anong alin sino saan nasaan bakit paano ilan ba",
);
const ASKS_IN_FRONT = list("is are was were do does did should will would has");
/** It did not happen, it may happen, or it is about something else. */
const NOT_A_RECORD = list(
  "not t never no hindi di wala walang huwag if kung want wants gusto plan planning plano maybe baka going budget badyet delete remove cancel change edit update burahin baguhin alisin refund remind reminder paalala",
);
const POLITE = /^\s*(?:(?:please|pls|can you|could you|paki)\s+)+/iu;

/**
 * Turns "I have an electricity bill of 2,450 due on the 28th" into a filled in form. Null when the sentence is
 * something else. What is not certain stays empty: the person sees the form, and nothing is saved before that.
 */
export function draftLocally(sentence: string, records: AskRecords, words: AnswerWords): LocalAnswer | null {
  const said = sentence.replace(POLITE, "");
  const text = plain(said);
  const has = (wanted: readonly string[]) => wanted.some((word) => hasWords(text, word));
  if (has(ASKS) || has(NOT_A_RECORD) || ASKS_IN_FRONT.includes(text.split(" ")[0] ?? "")) return null;
  if (said.includes("?") && !has(ADD)) return null;

  if (has(BOUGHT)) return expenseDraft(sentence, said, records, words);
  if (has(SPENT)) {
    // Paying a bill is recorded on the bill.
    const isPayment =
      has(BILL) || (billKind(said, records) !== null && !categoryIn(said, "expense", records.categories));
    return isPayment ? null : expenseDraft(sentence, said, records, words);
  }
  if (has(BILL) || (has(ADD) && billKind(said, records) !== null)) return billDraft(sentence, said, records, words);
  const isExpense = has(EXPENSE) || categoryIn(said, "expense", records.categories) !== null;
  return has(ADD) && isExpense ? expenseDraft(sentence, said, records, words) : null;
}

const billKind = (said: string, { categories }: AskRecords) => categoryIn(said, "bill", categories) ?? companyIn(said);

function expenseDraft(question: string, said: string, records: AskRecords, words: AnswerWords): LocalAnswer | null {
  const { rest: withoutDay, day, mentioned } = takeDay(said, records.today, "back");
  const { rest, amountCentavos } = takeAmount(withoutDay);
  const category = categoryIn(rest, "expense", records.categories);
  if (amountCentavos === null && !category) return null;
  const draft: AskDraft = {
    kind: "expense",
    merchant: shopIn(rest, category),
    categoryId: category?.id ?? "",
    amountCentavos,
    // As in the form: without a date, it was today.
    spentOn: mentioned ? day : records.today,
  };
  const candidate = { text: words.t("draft.expense"), records: [], draft, suggestions: [] };
  const answer = acceptAnswer(candidate, { question, results: [] });
  return answer && { intent: "add-expense", answer };
}

const addWords: ReadonlySet<string> = new Set([...ADD, "got", "received", "get", "natanggap", "dumating"]);

function billDraft(question: string, said: string, records: AskRecords, words: AnswerWords): LocalAnswer | null {
  const { rest: withoutDay, day } = takeDay(said, records.today, "ahead");
  const { rest, amountCentavos } = takeAmount(withoutDay);
  if (amountCentavos === null && day === null) return null;
  const company = companyIn(rest);
  const category =
    categoryIn(rest, "bill", records.categories) ?? records.categories.find(({ id }) => id === company?.categoryId);
  const draft: AskDraft = {
    kind: "bill",
    name: company?.name ?? category?.name ?? billNameIn(rest, addWords),
    categoryId: category?.id ?? "",
    amountCentavos,
    dueOn: day,
  };

  // It may be the amount of a bill that is there already. A second one would remind the family twice.
  const subject = findSubject(plain(rest), records);
  const found =
    subject && subject.bills.length > 0
      ? runLookup({ name: "list_bills", args: { search: subject.words } }, records)
      : null;
  const same =
    found?.ok && found.data.name === "list_bills" ? found.data.rows.find(({ status }) => status !== "paid") : undefined;
  const candidate = {
    text: same ? words.t("draft.billExists", { name: same.name }) : words.t("draft.bill"),
    records: same ? [{ entity: "billPeriods", id: same.id }] : [],
    draft,
    suggestions: [],
  };
  const answer = acceptAnswer(candidate, { question, results: found?.ok ? [found.data] : [] });
  return answer && { intent: "add-bill", answer };
}
