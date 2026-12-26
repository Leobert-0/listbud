import { MERCHANT_MAX } from "@listbud/domain";
import { builtInCategories } from "@listbud/ledger";
import type { AskCategory } from "../../records";
import { hasWords, plain, wordsOf } from "../../words";
import { smallWords } from "../smallWords";

/** The category of this kind with the longest word in the sentence. Null for two that fit as well. */
export function categoryIn(
  sentence: string,
  kind: AskCategory["kind"],
  categories: readonly AskCategory[],
): AskCategory | null {
  const text = plain(sentence);
  const found = categories
    .filter((category) => category.kind === kind)
    .map((category) => ({
      category,
      length: Math.max(0, ...wordsOf(category).map((word) => (hasWords(text, word) ? word.length : 0))),
    }))
    .filter(({ length }) => length > 0)
    .sort((a, b) => b.length - a.length);
  const [first, second] = found;
  return first && first.length !== second?.length ? first.category : null;
}

/** Companies whose name is also an ordinary word. They count only when they are written as a name. */
const alsoWords = ["DITO", "Smart", "Sky"];

/** A company such as Meralco, and the kind of bill it sends. Null for a kind when it sends two, such as Globe. */
export function companyIn(sentence: string): { name: string; categoryId: string | null } | null {
  const text = plain(sentence);
  const found = builtInCategories.flatMap(({ id, bill }) =>
    (bill?.providers ?? [])
      .filter((name) => hasWords(text, plain(name)) && (!alsoWords.includes(name) || sentence.includes(name)))
      .map((name) => ({ name, categoryId: id })),
  );
  const [first] = found.sort((a, b) => b.name.length - a.name.length);
  if (!first) return null;
  const kinds = found.filter(({ name }) => name === first.name);
  return { name: first.name, categoryId: kinds.length === 1 ? first.categoryId : null };
}

const WORD = String.raw`[\p{L}\p{N}&'’.-]+`;
const SHOP = new RegExp(String.raw`(?<!\p{L})(at|from|sa|kay)\s+(${WORD}(?:[ ]+${WORD})*)`, "giu");
/** A name ends here. */
const endOfName = new Set(
  "for on at from worth with using via and to in of ng nang na sa kay para gamit ang ako kami ko namin at".split(" "),
);
const LONGEST_NAME = 5;

const nameUntilEnd = (words: readonly string[]): string => {
  const end = words.findIndex((word) => endOfName.has(plain(word)));
  return words
    .slice(0, end === -1 ? undefined : end)
    .slice(0, LONGEST_NAME)
    .join(" ")
    .replace(/[.'’-]+$/u, "");
};

/** The shop after "at", "from", "sa" or "kay", as it was typed. "Sa pamimili" is what for, not where. */
export function shopIn(sentence: string, category: AskCategory | null): string {
  for (const [, before = "", words = ""] of sentence.matchAll(SHOP)) {
    const name = nameUntilEnd(words.replace(/^(?:the|isang)\s+/iu, "").split(/ +/));
    const isReason = before.toLowerCase() === "sa" && category !== null && wordsOf(category).includes(plain(name));
    if (plain(name) !== "" && !isReason) return name.slice(0, MERCHANT_MAX);
  }
  return "";
}

const BEFORE_BILL = new RegExp(String.raw`((?:${WORD}[ ]+){1,5})bill(?!\p{L})`, "iu");
const AFTER_BILL = new RegExp(
  String.raw`(?<!\p{L})(?:bill|bayarin|bayaran)[ ]+(?:sa|ng|for|from|kay)[ ]+(${WORD}(?:[ ]+${WORD})*)`,
  "iu",
);

/** What a bill of an unknown kind is called: "gym" in "a gym bill" and in "bill sa gym". */
export function billNameIn(sentence: string, verbs: ReadonlySet<string>): string {
  const isName = (word: string) => !smallWords.has(plain(word)) && !verbs.has(plain(word)) && plain(word) !== "new";
  const after = nameUntilEnd((AFTER_BILL.exec(sentence)?.[1] ?? "").split(/ +/).filter(isName));
  const before = (BEFORE_BILL.exec(sentence)?.[1] ?? "").trim().split(/ +/).filter(isName).join(" ");
  const name = after || before;
  return name.charAt(0).toUpperCase() + name.slice(1);
}
