import { builtInCategories } from "@listbud/ledger";
import type { AskCategory } from "./records";

/** Small letters without accents and signs, so "Señor's Wi-Fi" is found as "senor s wi fi". */
export const plain = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Whole words only: "rent" is not in "current". Both are plain text. */
export const hasWords = (text: string, words: string): boolean => words !== "" && ` ${text} `.includes(` ${words} `);

/** Everything people call a category, in both languages, as plain text. */
export function wordsOf(category: AskCategory): string[] {
  const builtIn = builtInCategories.find(({ id }) => id === category.id);
  const words = [category.name, ...(builtIn?.searchWords.en ?? []), ...(builtIn?.searchWords.fil ?? [])];
  return words.map(plain).filter((word) => word !== "");
}

/** "water" and "man" are in "Manila Water". Both are typed or saved text. */
export function isInName(search: string, name: string): boolean {
  const typed = plain(search);
  return typed !== "" && ` ${plain(name)}`.includes(` ${typed}`);
}

/** The same, and also a longer search such as "the water bill" for "Water". */
export const fits = (name: string, search: string): boolean =>
  isInName(search, name) || hasWords(plain(search), plain(name));

export const fitsCategory = (category: AskCategory | undefined, search: string): boolean =>
  category !== undefined && wordsOf(category).some((word) => fits(word, search));
