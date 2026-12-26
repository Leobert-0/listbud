import { type AskDraft, answerLocally, draftLocally } from "@listbud/agent";
import type { Language } from "@listbud/i18n";
import { beforeAll, describe, expect, it } from "vitest";
import { askSample } from "@/test/askSample";

/** Friday 25 December 2026. */
const TODAY = "2026-12-25";
const samples = {} as Record<Language, Awaited<ReturnType<typeof askSample>>>;
beforeAll(async () => {
  samples.en = await askSample("en");
  samples.fil = await askSample("fil");
});

/** The way the app does it: a question first. */
function say(sentence: string, language: Language = "en") {
  const { records, words } = samples[language];
  return answerLocally(sentence, records, words) ?? draftLocally(sentence, records, words);
}
const draftOf = (sentence: string, language?: Language) => say(sentence, language)?.answer.draft ?? null;

const bill = (name: string, categoryId: string, amountCentavos: number | null, dueOn: string | null): AskDraft => ({
  kind: "bill",
  name,
  categoryId,
  amountCentavos,
  dueOn,
});
const expense = (
  merchant: string,
  categoryId: string,
  amountCentavos: number | null,
  spentOn: string | null = TODAY,
): AskDraft => ({ kind: "expense", merchant, categoryId, amountCentavos, spentOn });

describe("a bill in a sentence", () => {
  it.each<[string, AskDraft]>([
    ["I have an electricity bill of 2,450 due on the 28th", bill("Electricity", "electricity", 2450_00, "2026-12-28")],
    ["My Meralco bill is ₱2,450.75, due Dec 28", bill("Meralco", "electricity", 2450_75, "2026-12-28")],
    ["Water bill 640 due 5th", bill("Water", "water", 640_00, "2027-01-05")],
    ["Add Netflix 549 every 5th", bill("Netflix", "subscription", 549_00, "2027-01-05")],
    ["Can you add a gym bill of 1500 due on January 3?", bill("Gym", "", 1500_00, "2027-01-03")],
    ["I have a bill of 500 due tomorrow", bill("", "", 500_00, "2026-12-26")],
    ["Internet bill due in 3 days", bill("Internet", "internet", null, "2026-12-28")],
    ["I got a Globe bill of 999 due 2027-01-15", bill("Globe", "", 999_00, "2027-01-15")],
    ["Globe internet bill 1,699 due next week", bill("Globe", "internet", 1699_00, null)],
    ["Rent bill of 8,000 due 01/05", bill("Rent or housing", "rent", 8000_00, null)],
    ["Water bill of 640 due on the 28th of February", bill("Water", "water", 640_00, "2027-02-28")],
    ["Water bill of 640 due February 30", bill("Water", "water", 640_00, null)],
  ])("%s", (sentence, draft) => {
    expect(say(sentence)).toMatchObject({ intent: "add-bill", answer: { draft } });
  });

  it.each<[string, AskDraft]>([
    ["May bill ako sa kuryente na 2,450, bayaran sa ika-28", bill("Electricity", "electricity", 2450_00, "2026-12-28")],
    ["May bayaran akong tubig na 640 sa 28", bill("Water", "water", 640_00, "2026-12-28")],
    [
      "May 2,450 akong bill sa kuryente, due sa Disyembre 28",
      bill("Electricity", "electricity", 2450_00, "2026-12-28"),
    ],
    ["Magdagdag ng bill sa gym na 1,500 tuwing 5", bill("Gym", "", 1500_00, "2027-01-05")],
    ["May bayarin akong 500 pesos bukas", bill("", "", 500_00, "2026-12-26")],
  ])("%s", (sentence, draft) => {
    const found = draftOf(sentence, "fil");
    // The name of a category is in the language of the app.
    const name = samples.fil.records.categories.find(({ id }) => id === draft.categoryId)?.name;
    expect(found).toEqual(name ? { ...draft, name } : draft);
  });

  it("points to a bill that is there already", () => {
    const answer = say("I have an electricity bill of 2,450 due on the 28th")?.answer;
    expect(answer?.text).toMatch(/^Electricity is already one of your bills\./);
    expect(answer?.records).toHaveLength(1);
    expect(say("I have a gym bill of 1,500 due on the 28th")?.answer).toMatchObject({
      text: "Check this bill, then save it.",
      records: [],
    });
  });
});

describe("an expense in a sentence", () => {
  it.each<[string, AskDraft]>([
    ["Bought groceries for 640 today", expense("", "groceries", 640_00)],
    [
      "Bought groceries at SM Supermarket for ₱1,200.25 yesterday",
      expense("SM Supermarket", "groceries", 1200_25, "2026-12-24"),
    ],
    ["I spent 120 on medicine from Mercury Drug on Dec 20", expense("Mercury Drug", "health", 120_00, "2026-12-20")],
    ["Paid 250 for parking", expense("", "transport", 250_00)],
    ["Bought 2 kilos of rice for 120", expense("", "", 120_00)],
    ["Bought milk tea for 3 people, 360 pesos", expense("", "", 360_00)],
    ["Add groceries 640", expense("", "groceries", 640_00)],
    ["Bought groceries", expense("", "groceries", null)],
    ["Bought groceries for 640 and 200", expense("", "groceries", null)],
    ["Bought groceries for 640 last week", expense("", "groceries", 640_00, null)],
    ["Bought groceries for 640 on Friday", expense("", "groceries", 640_00, null)],
    ["Bought groceries for 640 tomorrow", expense("", "groceries", 640_00, null)],
    ["Bought groceries on the 20th for 640", expense("", "groceries", 640_00, "2026-12-20")],
    ["Bought groceries on the 28th for 640", expense("", "groceries", 640_00, "2026-11-28")],
    ["Bought load for 100", expense("", "", 100_00)],
  ])("%s", (sentence, draft) => {
    expect(say(sentence)).toMatchObject({ intent: "add-expense", answer: { draft } });
  });

  it.each<[string, AskDraft]>([
    ["Bumili ng groceries, 640 kanina", expense("", "groceries", 640_00)],
    [
      "Bumili ako ng gamot sa Botika ni Aling Nena, 85 pesos kahapon",
      expense("Botika ni Aling Nena", "health", 85_00, "2026-12-24"),
    ],
    ["Gumastos ako ng 640 sa pamimili ngayon", expense("", "groceries", 640_00)],
    ["Nagbayad ako ng 120 sa Jollibee kagabi", expense("Jollibee", "", 120_00, "2026-12-24")],
    ["Bumili ng 2 kilo ng bigas, 120", expense("", "", 120_00)],
  ])("%s", (sentence, draft) => {
    expect(draftOf(sentence, "fil")).toEqual(draft);
  });
});

it.each([
  "How much did we spend on groceries?",
  "Did we buy groceries for 640?",
  "Have we paid the electricity bill?",
  "I paid the electricity bill, 2,450",
  "Nagbayad ako ng kuryente, 2,450",
  "Spent 2,450 on electricity",
  "I didn't buy groceries for 640",
  "Hindi ako bumili ng groceries na 640",
  "I want to add a bill of 500",
  "Add a budget of 5,000 for groceries",
  "Remind me of the bill on the 28th",
  "Delete the water bill of 640",
  "Magkano ang binili kong groceries, 640?",
  "Is my electricity bill 2,450?",
  "May bayaran ba ako sa 28?",
  "I have a bill",
  "640",
  "Hello",
])("makes no draft of: %s", (sentence) => {
  expect(draftOf(sentence)).toBeNull();
  expect(draftOf(sentence, "fil")).toBeNull();
});
