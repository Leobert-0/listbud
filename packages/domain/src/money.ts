import { z } from "zod";

/** Money is always a whole number of centavos. ₱2,450.75 is 245075. */
export const centavosSchema = z.number().int().nonnegative();
export type Centavos = z.infer<typeof centavosSchema>;

/** Turns typed text into centavos. Returns null when the text is not a valid amount. */
export function parsePesos(input: string): Centavos | null {
  const cleaned = input.replace(/[₱,\s]/g, "");
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const pesos = Number(match[1]);
  const centavos = Number((match[2] ?? "").padEnd(2, "0"));
  return pesos * 100 + centavos;
}

const pesoFormat = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

export function formatPesos(amount: Centavos): string {
  return pesoFormat.format(amount / 100); // division happens only here, for display
}

const shortFormat = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  notation: "compact",
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

/** "₱18.4k", for chart labels only. */
export function formatPesosShort(amount: Centavos): string {
  return shortFormat.format(amount / 100).replace("K", "k");
}

/** For the spoken form: 245075 is 2,450 pesos and 75 centavos. */
export function splitPesos(amount: Centavos): { pesos: number; centavos: number } {
  return { pesos: Math.floor(amount / 100), centavos: amount % 100 };
}

export function sumCentavos(amounts: readonly Centavos[]): Centavos {
  return amounts.reduce((total, amount) => total + amount, 0);
}
