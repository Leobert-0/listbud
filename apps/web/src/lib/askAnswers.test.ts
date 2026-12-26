import {
  type AnswerWords,
  type AskAnswer,
  type AskRecords,
  type AskToolCall,
  acceptAnswer,
  amountDueAnswer,
  budgetAnswer,
  dueDateAnswer,
  dueNextAnswer,
  expensesAnswer,
  type LookupResult,
  lastPaidAnswer,
  overdueAnswer,
  plainAnswer,
  receiptAnswer,
  runLookup,
  spentAnswer,
  toPayAnswer,
} from "@listbud/agent";
import { initI18n, type Language } from "@listbud/i18n";
import { builtInCategories } from "@listbud/ledger";
import { createSampleHousehold } from "@listbud/mocks";
import { beforeAll, describe, expect, it } from "vitest";

/** The texts are in i18n, which the agent package may not run. So its answers are read here, in both languages. */
const TODAY = "2026-12-25";
const sample = createSampleHousehold({ seed: 1, today: TODAY });
const words = {} as Record<Language, AnswerWords>;
const records = {} as Record<Language, AskRecords>;

beforeAll(async () => {
  for (const language of ["en", "fil"] as const) {
    const i18n = await initI18n(language);
    const name = i18n.getFixedT(language, ["common", "categories"] as const);
    words[language] = { t: i18n.getFixedT(language, "ask"), language, today: TODAY };
    records[language] = {
      ...sample,
      periods: sample.billPeriods,
      today: TODAY,
      categories: builtInCategories.map(({ id, kind, nameKey }) => ({ id, kind, name: name(nameKey) })),
    };
  }
});

type Found<Name> = Extract<LookupResult, { name: Name }>;
type Say<Name> = (found: Found<Name>, words: AnswerWords) => AskAnswer;

/** The text in one language. It must pass the same check as an answer of the model. */
function say<Name extends AskToolCall["name"]>(
  name: Name,
  args: object,
  template: Say<Name>,
  language: Language = "en",
) {
  const result = runLookup({ name, args }, records[language]);
  if (!result.ok) throw new Error("The lookup was refused");
  const answer = template(result.data as Found<Name>, words[language]);
  const accepted = acceptAnswer(answer, { question: "", results: [result.data] });
  expect(accepted, answer.text).toEqual(answer);
  expect(answer.text).not.toMatch(/answer\.|\{\{|undefined/);
  return { text: answer.text, records: answer.records.length };
}
const both = <Name extends AskToolCall["name"]>(name: Name, args: object, template: Say<Name>) => [
  say(name, args, template).text,
  say(name, args, template, "fil").text,
];

describe("answers about bills", () => {
  it("what is due next, with the overdue one first", () => {
    expect(both("list_bills", {}, dueNextAnswer)).toEqual([
      "Internet is 5 days overdue. It was due Dec 20. The amount is ₱1,699.00. The next one is Electricity, due Dec 28.",
      "5 araw nang lagpas ang Internet. Dapat nabayaran ito noong Dis 20. ₱1,699.00 ang halaga. Ang susunod ay Electricity, sa Dis 28.",
    ]);
    expect(say("list_bills", { from: TODAY }, dueNextAnswer).text).toBe(
      "Electricity is due Dec 28. The amount is ₱2,450.75.",
    );
    expect(say("list_bills", { status: "paid" }, dueNextAnswer).text).toBe("Nothing is due. Every bill is paid.");
    expect(say("list_bills", { search: "yacht" }, dueNextAnswer).text).toBe("There are no bills yet.");
  });

  it("when one is due", () => {
    expect(both("list_bills", { search: "kuryente" }, dueDateAnswer)).toEqual([
      "Electricity is due Dec 28. The amount is ₱2,450.75.",
      "Sa Dis 28 ang bayaran ng Electricity. ₱2,450.75 ang halaga.",
    ]);
    expect(say("list_bills", { search: "water" }, dueDateAnswer).text).toBe(
      "Water is due Dec 31. The amount is not set yet.",
    );
    // Half of it is paid.
    expect(say("list_bills", { search: "school" }, dueDateAnswer).text).toBe(
      "School fees is due Jan 4, 2027. ₱2,200.00 is left to pay.",
    );
    expect(say("list_bills", { search: "rent", to: TODAY }, dueDateAnswer).text).toBe(
      "The Rent bill that was due Dec 1 is paid.",
    );
    expect(say("list_bills", { search: "gym" }, dueDateAnswer).text).toBe("There is no bill like that.");
  });

  it("lists the bills when more than one fits", () => {
    expect(say("list_bills", {}, dueDateAnswer)).toEqual({ text: "6 bills fit. Which one do you mean?", records: 6 });
  });

  it("how much one is", () => {
    expect(both("list_bills", { search: "PLDT" }, amountDueAnswer)).toEqual([
      "Internet is ₱1,699.00, due Dec 20.",
      "₱1,699.00 ang Internet, bayaran sa Dis 20.",
    ]);
    expect(both("list_bills", { search: "tubig" }, amountDueAnswer)).toEqual([
      "The amount of Water is not set yet. It is due Dec 31.",
      "Wala pang halaga ang Water. Sa Dis 31 ang bayaran nito.",
    ]);
  });

  it("what is overdue", () => {
    expect(say("list_bills", { status: "overdue" }, overdueAnswer)).toEqual({
      text: "Internet is 5 days overdue. It was due Dec 20. The amount is ₱1,699.00.",
      records: 1,
    });
    expect(both("list_bills", { status: "overdue", search: "water" }, overdueAnswer)).toEqual([
      "Nothing is overdue.",
      "Walang lagpas na.",
    ]);
  });

  it("how much is still to pay, with the bills that have no amount", () => {
    // Internet 1,699.00 and Electricity 2,450.75. School fees and the postpaid plan are due in January.
    expect(both("list_bills", { to: "2026-12-31" }, (found, own) => toPayAnswer(found, "2026-12", own))).toEqual([
      "₱4,149.75 is still to pay in December. 1 bill has no amount yet, so it is not counted.",
      "₱4,149.75 pa ang babayaran sa Disyembre. 1 bill ang wala pang halaga, kaya hindi ito kasama.",
    ]);
    const only = (search: string) =>
      say("list_bills", { to: "2026-12-31", search }, (found, own) => toPayAnswer(found, "2026-12", own)).text;
    expect(only("water")).toBe("1 bill is still to pay in December. Its amount is not set yet.");
    expect(only("rent")).toBe("Nothing is left to pay in December.");
  });

  it("when one was last paid", () => {
    const [en, fil] = both("list_bills", { search: "Meralco" }, lastPaidAnswer);
    expect(en).toBe("Electricity was last paid on Nov 28: ₱2,561.90 for the bill due Nov 28.");
    expect(fil).toBe("Huling binayaran ang Electricity noong Nob 28: ₱2,561.90 para sa bill na bayaran noong Nob 28.");
    expect(say("list_bills", { search: "Meralco", from: TODAY }, lastPaidAnswer).text).toBe(
      "There is no payment for Electricity yet.",
    );
  });

  it("where a receipt is", () => {
    const [en, fil] = both("list_bills", { search: "Meralco" }, receiptAnswer);
    expect(en).toMatch(/^Here (is the receipt|are 2 receipts) of Electricity, due /);
    expect(fil).toMatch(/^Ito ang .*resibo ng Electricity, bayaran sa /);
    expect(say("list_bills", { search: "Globe" }, receiptAnswer).text).toBe(
      "There is no receipt of Postpaid plan yet.",
    );
  });
});

describe("answers about money", () => {
  const december = { from: "2026-12-01", to: "2026-12-31" };
  it("what was spent, with words for the dates", () => {
    const total = both("get_spending", december, spentAnswer);
    expect(total[0]).toMatch(/^₱[\d,]+\.\d\d was spent so far in December\.$/);
    expect(total[1]).toMatch(/^₱[\d,]+\.\d\d ang nagastos ngayong Disyembre\.$/);
    const when = (from: string, to: string) =>
      say("get_spending", { from, to }, spentAnswer).text.replace(/^.*spent /, "");
    expect(when("2026-11-01", "2026-11-30")).toBe("in November.");
    expect(when(TODAY, TODAY)).toBe("today.");
    expect(when("2026-12-24", "2026-12-24")).toBe("yesterday.");
    expect(when("2026-12-14", "2026-12-20")).toBe("from Dec 14 to Dec 20.");
    expect(when("2025-12-01", "2025-12-31")).toBe("in December 2025.");
  });

  it("what was spent on a category", () => {
    expect(both("get_spending", { ...december, categoryId: "insurance" }, spentAnswer)).toEqual([
      "Nothing was spent on Insurance so far in December.",
      "Walang nagastos sa Insurance ngayong Disyembre.",
    ]);
    expect(say("get_spending", { ...december, categoryId: "rent" }, spentAnswer)).toEqual({
      text: "₱9,500.00 was spent on Rent or housing so far in December.",
      records: 1,
    });
  });

  it("what is left of a budget", () => {
    const groceries = { id: "groceries", name: "Groceries" };
    const [en, fil] = both("get_budget", { month: "2026-12" }, (found, own) => budgetAnswer(found, groceries, own));
    expect(en).toMatch(/budget for Groceries in December.* of ₱6,000\.00 is spent\.$/);
    expect(fil).toMatch(/budget sa Pamimili para sa Disyembre/);
    const water = { id: "water", name: "Water" };
    expect(say("get_budget", { month: "2026-12" }, (found, own) => budgetAnswer(found, water, own)).text).toBe(
      "There is no budget for Water in December.",
    );
    expect(say("get_budget", { month: "2026-01" }, (found, own) => budgetAnswer(found, null, own)).text).toBe(
      "There is no budget for January.",
    );
  });

  it("which expenses fit", () => {
    expect(say("find_expenses", { search: "gasul" }, expensesAnswer).text).toMatch(
      /^\d expenses fit, ₱.* The latest is from /,
    );
    expect(both("find_expenses", { search: "yacht" }, expensesAnswer)).toEqual([
      "There is no expense like that.",
      "Walang gastos na ganoon.",
    ]);
  });
});

it("has fixed words for every lookup, when an answer did not pass", () => {
  expect(say("list_bills", {}, plainAnswer)).toEqual({ text: "This is what the records show.", records: 10 });
  expect(say("list_bills", { search: "Meralco" }, plainAnswer).text).toMatch(/^Electricity is due/);
  for (const language of ["en", "fil"] as const) {
    say("get_spending", { from: "2026-12-01", to: TODAY, groupBy: "category" }, plainAnswer, language);
    say("get_budget", { month: "2026-12" }, plainAnswer, language);
    say("find_expenses", { search: "" }, plainAnswer, language);
  }
});
