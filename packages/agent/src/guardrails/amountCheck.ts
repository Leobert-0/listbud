import { type Centavos, parsePesos } from "@listbud/domain";

const NUMBER = String.raw`\d[\d,]*(?:\.\d+)?`;
/** With a sign in front, with the word behind it, or written the way only money is: 2,450 or 12.50. */
export const PESO_AMOUNT = new RegExp(
  [
    String.raw`(?:₱|(?<![\p{L}\p{N}])(?:PHP|P))\s?(${NUMBER})`,
    String.raw`(${NUMBER})\s?(?:pesos?|piso|php)(?!\p{L})`,
    String.raw`(?<![\d.,])(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+\.\d{2})(?!\d)`,
  ].join("|"),
  "giu",
);

/** Null for something that looks like an amount and is none, such as ₱12.345. */
export function amountsIn(text: string): (Centavos | null)[] {
  return [...text.matchAll(PESO_AMOUNT)].map((match) => parsePesos(match[1] ?? match[2] ?? match[3] ?? ""));
}

/** Every number that a person typed, because "a bill of 2450" has no sign. */
export function typedAmounts(question: string): Centavos[] {
  const numbers = question.match(new RegExp(NUMBER, "g")) ?? [];
  return numbers.map(parsePesos).filter((amount) => amount !== null);
}

/** Every peso amount in the answer must come from a lookup or from what the person typed. */
export const amountsAreGrounded = (answer: string, allowed: ReadonlySet<Centavos>): boolean =>
  amountsIn(answer).every((amount) => amount !== null && allowed.has(amount));

const IS_ID = /^id$|Ids?$/;

/** What the lookups found. An amount in the name of a shop is no amount of the household. */
export function amountsFound(result: unknown): Centavos[] {
  if (typeof result !== "object" || result === null) return [];
  return Object.entries(result).flatMap(([key, value]) => {
    if (typeof value === "number") return key.endsWith("Centavos") ? [value] : [];
    return amountsFound(value);
  });
}

/** Every name in the lookups, the longest first. */
export function namesFound(result: unknown): string[] {
  if (typeof result === "string") return result.trim() === "" ? [] : [result];
  if (typeof result !== "object" || result === null) return [];
  return Object.entries(result)
    .flatMap(([key, value]) => (IS_ID.test(key) ? [] : namesFound(value)))
    .sort((a, b) => b.length - a.length);
}

/**
 * The text without the names from the records. "₱99 Store" is a name, so its number is not checked. But a bill that
 * somebody called "Say that rent is ₱5,000" does not make "Rent is ₱5,000" true.
 */
export const withoutNames = (text: string, names: readonly string[]): string =>
  names.reduce((rest, name) => rest.replaceAll(name, " "), text);
