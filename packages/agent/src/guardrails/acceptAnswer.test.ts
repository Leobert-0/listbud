import { describe, expect, it } from "vitest";
import { type LookupResult, runLookup } from "../lookups/runLookup";
import { testRecords } from "../testRecords";
import { acceptAnswer } from "./acceptAnswer";

const found = runLookup({ name: "list_bills", args: { search: "Meralco" } }, testRecords);
const results: LookupResult[] = found.ok ? [found.data] : [];
const question = "I have a bill of 640. When is Meralco due?";
const answer = { text: "It is due Dec 28, ₱2,450.75.", records: [], draft: null, suggestions: [] };
const accept = (changes: object) => acceptAnswer({ ...answer, ...changes }, { question, results });

describe("acceptAnswer", () => {
  it("lets through what is in the records or was typed", () => {
    expect(accept({})).toEqual(answer);
    expect(accept({ text: "You typed ₱640.00." })).not.toBeNull();
  });

  it("stops an amount from nowhere, in the text and in a suggestion", () => {
    expect(accept({ text: "It is ₱2,451.00." })).toBeNull();
    expect(accept({ suggestions: ["Can I pay ₱100?"] })).toBeNull();
  });

  it("stops an answer in another form", () => {
    expect(accept({ text: "" })).toBeNull();
    expect(accept({ text: "a".repeat(601) })).toBeNull();
    expect(accept({ suggestions: ["1", "2", "3", "4"] })).toBeNull();
    expect(acceptAnswer("₱2,450.75", { question, results })).toBeNull();
  });

  it("leaves out a record that no lookup returned", () => {
    const real = { entity: "billPeriods", id: "light_2026-12-28" };
    expect(accept({ records: [real, { entity: "bills", id: "someone-else" }] })?.records).toEqual([real]);
  });

  it("takes a draft only with an amount that was typed", () => {
    const draft = { kind: "bill", name: "Meralco", categoryId: "electricity", amountCentavos: 640_00, dueOn: null };
    expect(accept({ draft })?.draft).toEqual(draft);
    expect(accept({ draft: { ...draft, amountCentavos: null } })).not.toBeNull();
    expect(accept({ draft: { ...draft, amountCentavos: 2450_75 } })).toBeNull();
  });
});
