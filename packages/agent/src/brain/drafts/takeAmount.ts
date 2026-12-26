import { type Centavos, parsePesos } from "@listbud/domain";
import { amountsIn, PESO_AMOUNT } from "../../guardrails/amountCheck";
import { CUT } from "./cut";

const NUMBER = String.raw`\d[\d,]*(?:\.\d+)?`;
/** "2 kilos", "for 4 people", "9:00", "Unit 4B" and "1.2k" are not amounts. */
const OTHER_NUMBERS = new RegExp(
  [
    String.raw`${NUMBER}\s*(?:kg|kilos?|g|grams?|l|liters?|litro|ml|pcs?|pieces?|piraso|packs?|sachets?|box(?:es)?|kahon|bot(?:tles?|e)|dozen|dosena|x|people|persons?|kids|tao|katao|bata|days?|araw|months?|buwan|years?|taon|kwh|m³|cubic)(?!\p{L})`,
    String.raw`\d+(?::\d+)+`,
    String.raw`(?!(?:php|p)\s?\d)\p{L}+-?\d[\d,.]*`,
    String.raw`${NUMBER}(?!\s?(?:php|pesos?|piso))\p{L}+`,
  ]
    .map((source) => String.raw`(?<![\p{L}\p{N}₱.,])(?:${source})`)
    .join("|"),
  "giu",
);
/** Words that come before what something cost. */
const AFTER_PRICE_WORD = new RegExp(
  String.raw`(?<!\p{L})(?:for|worth|halagang|amounting\s+to|spent|paid|gumastos\s+(?:ako\s+|kami\s+)?ng)\s+(${NUMBER})(?![\d,.]*\d)`,
  "giu",
);
/** "640 and 200" are two things that were bought. */
const ONE_MORE = /(?<!\p{L})(?:and|plus|at|saka|tapos)\s+₱?\s?\d/iu;
const ANY_NUMBER = new RegExp(NUMBER, "g");

export type TakenAmount = {
  rest: string;
  /** Null when there is none, or when two numbers could be it. */
  amountCentavos: Centavos | null;
};

/** Takes the amount out of a sentence that has no dates any more. It does not choose between two. */
export function takeAmount(sentence: string): TakenAmount {
  const text = sentence.replace(OTHER_NUMBERS, CUT);
  const afterWord = [...text.matchAll(AFTER_PRICE_WORD)].map(([, number = ""]) => parsePesos(number));
  const bare = (text.match(ANY_NUMBER) ?? []).map(parsePesos);
  const [amount = null, ...others] = [amountsIn(text), afterWord, bare].find((amounts) => amounts.length > 0) ?? [];
  const rest = text.replace(PESO_AMOUNT, CUT).replace(ANY_NUMBER, CUT);
  return {
    rest,
    amountCentavos: others.length === 0 && amount && !(bare.length > 1 && ONE_MORE.test(text)) ? amount : null,
  };
}
