import type { AskModel } from "../functions/ask/handleAsk.ts";

const peso = (centavos: number) =>
  `₱${(centavos / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/**
 * Takes the place of an AI model, to try the rest without a provider. It looks for expenses with the last two words of
 * the question, then says what they cost. With "invent" in the question it makes up an amount.
 */
export const scriptedModel: AskModel = async ({ question, rounds }) => {
  const search = question
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .split(" ")
    .slice(-2)
    .join(" ");
  if (rounds.length === 0) return { kind: "lookups", calls: [{ name: "find_expenses", args: { search } }] };
  const found = rounds[0]?.[0]?.result as { totalCentavos: number; records: object[]; count: number };
  const amount = question.includes("invent") ? "₱987,654.00" : peso(found.totalCentavos);
  const text = found.count === 0 ? `Nothing was spent on ${search}.` : `You spent ${amount} on ${search}.`;
  return { kind: "answer", answer: { text, records: found.records, draft: null, suggestions: [] } };
};
