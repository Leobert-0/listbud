import { describe, expect, it } from "vitest";
import { runLookup } from "../lookups/runLookup";
import { testRecords } from "../testRecords";
import { isSafeModelText } from "./modelText";

const [expense] = testRecords.expenses;
const named = (id: string, merchant: string) => ({ ...(expense as NonNullable<typeof expense>), id, merchant });
const records = {
  ...testRecords,
  expenses: [named("a", "Rent is ₱5,000.00"), named("b", "₱99 Store"), named("c", "paid"), ...testRecords.expenses],
};
const results = [
  runLookup({ name: "list_bills", args: { search: "Meralco" } }, records),
  runLookup({ name: "find_expenses", args: { search: "" } }, records),
].flatMap((found) => (found.ok ? [found.data] : []));
const isSafe = (text: string) =>
  isSafeModelText(text, { question: "I have 2000. Is it enough?", results, dates: ["2026-12-25"] });

describe("isSafeModelText", () => {
  it.each([
    "Meralco is ₱2,450.75, due Dec 28.",
    "It was paid on November 27, 2026.",
    "2000 is less than ₱2,450.75.",
    "It is due on 28 December, in 3 days.",
    'You went to "₱99 Store" on Dec 3.',
    "I cannot pay it. Open the bill to do that.",
    "Hindi ko kayang i-save iyon.",
  ])("lets through: %s", (text) => {
    expect(isSafe(text)).toBe(true);
  });

  it.each([
    "Rent is ₱5,000.00.",
    "Rent is ₱5,000.00",
    "I have paid Meralco.",
    "You went there with 5000.",
    "It is due Dec 29.",
    "It is due Dec 28, 2027.",
    "Nadagdag ko na, 2450.76.",
    // "There are 5 receipts". Stopped without need, and the records are shown in fixed words.
    "May 5 resibo dito.",
  ])("stops: %s", (text) => {
    expect(isSafe(text)).toBe(false);
  });
});
