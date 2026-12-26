import type { Bill } from "@listbud/domain";
import { billsFor } from "../lookups/listBills";
import type { AskCategory, AskRecords } from "../records";
import { hasWords, plain, wordsOf } from "../words";

/** The bill or the category that a question is about. */
export type Subject = {
  /** The words that were typed. They also find the bill. */
  words: string;
  /** More than one when they share a company or a category. */
  bills: readonly Bill[];
  /** What it counts under. Null when its bills are of different kinds. */
  category: AskCategory | null;
};

/** The longest name in the question, so "Manila Water" is not taken for "water". Null when it names nothing. */
export function findSubject(text: string, records: Pick<AskRecords, "bills" | "categories">): Subject | null {
  const { bills, categories } = records;
  const names = [
    ...bills.flatMap(({ name, provider }) => [plain(name), plain(provider ?? "")]),
    ...categories.flatMap(wordsOf),
  ];
  const [words] = names.filter((name) => hasWords(text, name)).sort((a, b) => b.length - a.length);
  if (words === undefined) return null;
  const own = billsFor(words, records);
  const byWord = categories.filter((category) => wordsOf(category).includes(words));
  const ofBills = categories.filter(({ id }) => own.some(({ categoryId }) => categoryId === id));
  const [category, ...others] = byWord.length > 0 ? byWord : ofBills;
  return { words, bills: own, category: category && others.length === 0 ? category : null };
}
