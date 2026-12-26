import { addDays, addMonths, type LocalDate, type Month } from "@listbud/domain";
import { firstDayOf, lastDayOf, monthOf } from "@listbud/ledger";
import { hasWords } from "../words";

export type DateRange = { from: LocalDate; to: LocalDate };
type DatePhrase = { words: readonly string[]; range: (today: LocalDate) => DateRange };

const day =
  (days: number) =>
  (today: LocalDate): DateRange => ({ from: addDays(today, days), to: addDays(today, days) });
/** Monday to Sunday. */
const week =
  (weeks: number) =>
  (today: LocalDate): DateRange => {
    const sinceMonday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
    const from = addDays(today, 7 * weeks - sinceMonday);
    return { from, to: addDays(from, 6) };
  };
export const wholeMonth = (month: Month): DateRange => ({ from: firstDayOf(month), to: lastDayOf(month) });
const month =
  (months: number) =>
  (today: LocalDate): DateRange =>
    wholeMonth(monthOf(addMonths(firstDayOf(monthOf(today)), months)));
const year =
  (years: number) =>
  (today: LocalDate): DateRange => {
    const name = Number(today.slice(0, 4)) + years;
    return { from: `${name}-01-01`, to: `${name}-12-31` };
  };

const phrases: readonly DatePhrase[] = [
  { words: ["today", "ngayong araw", "ngayon", "ngayong araw na ito"], range: day(0) },
  { words: ["yesterday", "kahapon"], range: day(-1) },
  { words: ["tomorrow", "bukas"], range: day(1) },
  { words: ["this week", "ngayong linggo", "sa linggong ito", "ngayong linggong ito"], range: week(0) },
  {
    words: ["last week", "nakaraang linggo", "noong isang linggo", "nung isang linggo", "nakalipas na linggo"],
    range: week(-1),
  },
  { words: ["next week", "susunod na linggo", "sa isang linggo"], range: week(1) },
  { words: ["this month", "ngayong buwan", "sa buwang ito", "ngayong buwan na ito"], range: month(0) },
  {
    words: ["last month", "nakaraang buwan", "noong isang buwan", "nung isang buwan", "nakalipas na buwan"],
    range: month(-1),
  },
  { words: ["next month", "susunod na buwan", "sa isang buwan"], range: month(1) },
  { words: ["this year", "ngayong taon", "sa taong ito"], range: year(0) },
  { words: ["last year", "nakaraang taon", "noong isang taon", "nung isang taon"], range: year(-1) },
];

/** "may" alone is "there is" in Filipino, and "might" in English. */
const months: readonly (readonly string[])[] = [
  ["january", "enero"],
  ["february", "pebrero"],
  ["march", "marso"],
  ["april", "abril"],
  ["in may", "of may", "for may", "last may", "mayo"],
  ["june", "hunyo"],
  ["july", "hulyo"],
  ["august", "agosto"],
  ["september", "setyembre"],
  ["october", "oktubre"],
  ["november", "nobyembre"],
  ["december", "disyembre"],
];

export type FoundDates = {
  /** The words that were typed. */
  words: string;
  /** For what was spent: a month that is over or has begun. For bills: the nearest one. */
  range: (looking: "back" | "around") => DateRange;
};

/** The longest phrase in the question. Null when it has no dates. */
export function findDates(text: string, today: LocalDate): FoundDates | null {
  const named = phrases.flatMap(({ words, range }) =>
    words.map((word) => ({ words: word, range: () => range(today) })),
  );
  const byMonth = months.flatMap((words, index) => words.map((word) => monthNamed(text, word, index + 1, today)));
  const found = [...named, ...byMonth].filter(({ words }) => hasWords(text, words));
  return found.sort((a, b) => b.words.length - a.words.length)[0] ?? null;
}

function monthNamed(text: string, word: string, number: number, today: LocalDate): FoundDates {
  const written = new RegExp(`(?:^| )(${word} (20\\d\\d))(?= |$)`).exec(text);
  const inYear = (year: number): Month => `${year}-${String(number).padStart(2, "0")}`;
  if (written?.[1]) return { words: written[1], range: () => wholeMonth(inYear(Number(written[2]))) };
  const thisYear = Number(today.slice(0, 4));
  const ahead = number - Number(today.slice(5, 7));
  return {
    words: word,
    range: (looking) => {
      if (looking === "back") return wholeMonth(inYear(ahead > 0 ? thisYear - 1 : thisYear));
      return wholeMonth(inYear(ahead > 6 ? thisYear - 1 : ahead < -6 ? thisYear + 1 : thisYear));
    },
  };
}
