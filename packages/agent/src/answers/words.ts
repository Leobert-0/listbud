import { addDays, formatLocalDate, type LocalDate, type Month } from "@listbud/domain";
import type { Language, TFunction } from "@listbud/i18n";
import { firstDayOf, lastDayOf, monthOf } from "@listbud/ledger";
import type { AskAnswer, RecordRef } from "../schemas";

/** The language of the answer, and the day of the question. The app brings the texts. */
export type AnswerWords = { t: TFunction<"ask">; language: Language; today: LocalDate };

export const answer = (sentences: readonly string[], records: readonly RecordRef[] = []): AskAnswer => ({
  text: sentences.join(" "),
  records: records.slice(0, 10),
  draft: null,
  suggestions: [],
});

/** "Dec 28", and with the year when it is another one. */
export const dateIn = ({ language, today }: AnswerWords, date: LocalDate): string =>
  formatLocalDate(date, language, date.slice(0, 4) === today.slice(0, 4) ? "short" : "long");

/** "December", or "December 2025". */
export function monthIn({ language, today }: AnswerWords, month: Month): string {
  const name = formatLocalDate(firstDayOf(month), language, "monthLong");
  return month.slice(0, 4) === today.slice(0, 4) ? name : `${name} ${month.slice(0, 4)}`;
}

/** "so far in December", "in November", "yesterday", "from Dec 1 to Dec 7". */
export function whenIn(words: AnswerWords, from: LocalDate, to: LocalDate): string {
  const { t, today } = words;
  if (from === to) {
    if (from === today) return t("answer.when.today");
    if (from === addDays(today, -1)) return t("answer.when.yesterday");
    return t("answer.when.day", { date: dateIn(words, from) });
  }
  const month = monthOf(from);
  if (from === firstDayOf(month)) {
    const name = monthIn(words, month);
    if (month === monthOf(today) && to >= today && to <= lastDayOf(month)) {
      return t("answer.when.soFar", { month: name });
    }
    if (to === lastDayOf(month)) return t("answer.when.month", { month: name });
  }
  return t("answer.when.range", { from: dateIn(words, from), to: dateIn(words, to) });
}
