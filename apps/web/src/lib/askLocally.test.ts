import { type AskIntent, answerLocally } from "@listbud/agent";
import type { Language } from "@listbud/i18n";
import { beforeAll, describe, expect, it } from "vitest";
import { askSample } from "@/test/askSample";

const samples = {} as Record<Language, Awaited<ReturnType<typeof askSample>>>;
beforeAll(async () => {
  samples.en = await askSample("en");
  samples.fil = await askSample("fil");
});

const ask = (question: string, language: Language = "en") => {
  const { records, words } = samples[language];
  return answerLocally(question, records, words);
};

/** Item 40 of the build plan has the ten questions. The answer says the same as the screens for this household. */
const tenQuestions: [AskIntent, en: string, enText: RegExp, fil: string, filText: RegExp][] = [
  [
    "due-next",
    "What's due next?",
    /^Internet is 5 days overdue.* The next one is Electricity, due Dec 28\.$/,
    "Ano ang susunod na bayarin?",
    /^5 araw nang lagpas ang Internet.* Ang susunod ay Electricity, sa Dis 28\.$/,
  ],
  [
    "due-date",
    "When is my electricity bill due?",
    /^Electricity is due Dec 28\. The amount is ₱2,450\.75\.$/,
    "Kailan ang bayaran ng kuryente?",
    /^Sa Dis 28 ang bayaran ng Electricity\. ₱2,450\.75 ang halaga\.$/,
  ],
  [
    "overdue",
    "What's overdue?",
    /^Internet is 5 days overdue/,
    "May lagpas na ba?",
    /^5 araw nang lagpas ang Internet/,
  ],
  [
    "amount-due",
    "How much is the water bill?",
    /^The amount of Water is not set yet\. It is due Dec 31\.$/,
    "Magkano ang bill sa tubig?",
    /^Wala pang halaga ang Water/,
  ],
  [
    "to-pay",
    "How much do we still need to pay this month?",
    /^₱4,149\.75 is still to pay in December\. 1 bill has no amount yet/,
    "Magkano pa ang kailangan nating bayaran ngayong buwan?",
    /^₱4,149\.75 pa ang babayaran sa Disyembre\./,
  ],
  [
    "spent",
    "How much did we spend this month?",
    /^₱[\d,.]+\d was spent so far in December\.$/,
    "Magkano ang nagastos natin ngayong buwan?",
    /^₱[\d,.]+\d ang nagastos ngayong Disyembre\.$/,
  ],
  [
    "spent-category",
    "How much did we spend on groceries last month?",
    /^₱[\d,.]+\d was spent on Groceries in November\.$/,
    "Magkano ang nagastos natin sa pamimili noong nakaraang buwan?",
    /^₱[\d,.]+\d ang nagastos sa Pamimili noong Nobyembre\.$/,
  ],
  [
    "budget-left",
    "How much is left in the grocery budget?",
    /budget for Groceries in December.* of ₱6,000\.00 is spent\.$/,
    "Magkano ang natitira sa budget sa pamimili?",
    /budget sa Pamimili para sa Disyembre/,
  ],
  [
    "last-paid",
    "When did we last pay Meralco?",
    /^Electricity was last paid on Nov 28: ₱2,561\.90 for the bill due Nov 28\.$/,
    "Kailan tayo huling nagbayad sa Meralco?",
    /^Huling binayaran ang Electricity noong Nob 28: ₱2,561\.90/,
  ],
  [
    "find-receipt",
    "Show the receipt for the internet bill.",
    /^(Here (is the receipt|are \d receipts)|There is no receipt) of Internet/,
    "Ipakita ang resibo ng internet bill.",
    /resibo (ng|ang) Internet/,
  ],
];

describe("the ten questions", () => {
  it.each(tenQuestions)("%s: %s", (intent, en, enText, fil, filText) => {
    expect(ask(en)).toMatchObject({ intent, answer: { text: expect.stringMatching(enText) } });
    expect(ask(fil, "fil")).toMatchObject({ intent, answer: { text: expect.stringMatching(filText) } });
  });
});

describe("the same things in other words", () => {
  it.each<[AskIntent, string[]]>([
    [
      "due-next",
      [
        "What is the next bill?",
        "when is the next bill due",
        "What bills are due soon?",
        "Ano ang susunod na babayaran?",
        "What's due?",
      ],
    ],
    [
      "due-between",
      [
        "What is due this week?",
        "what do we need to pay next month",
        "Ano ang bayarin ngayong linggo?",
        "May babayaran ba bukas?",
        "Bills due in January",
      ],
    ],
    [
      "due-date",
      [
        "When is the water bill due?",
        "kelan bayaran ng internet",
        "Kailan ang due date ng Meralco?",
        "Is the rent overdue?",
        "When do I need to pay PLDT?",
        "When is the next electricity bill due?",
        "Lagpas na ba ang internet?",
      ],
    ],
    ["overdue", ["Are any bills overdue?", "Ano ang lagpas na?", "What is past due", "OVERDUE"]],
    [
      "amount-due",
      [
        "How much is Globe?",
        "how much do we owe Meralco",
        "Magkano ang babayaran sa kuryente?",
        "How much is left to pay for school fees?",
        "How much was the electricity bill last month?",
      ],
    ],
    [
      "to-pay",
      [
        "How much do we owe?",
        "Magkano ang lahat ng babayaran?",
        "How much do we still have to pay?",
        "Magkano pa ang kulang natin?",
      ],
    ],
    [
      "spent",
      [
        "How much did we spend yesterday?",
        "Magkano ang gastos natin kahapon?",
        "total expenses last week",
        "How much did we spend in November?",
        "How much did we pay last month?",
        "Magkano nagastos natin noong Nobyembre 2026?",
      ],
    ],
    [
      "spent-category",
      [
        "Magkano ang nagastos sa pamimili?",
        "How much did we spend on groceries this month?",
        "how much did we pay for water last month",
        "Magkano ang gastos natin sa gamot ngayong taon?",
        "Magkano ang binayaran natin sa tubig noong nakaraang buwan?",
      ],
    ],
    [
      "budget-left",
      [
        "How much is left for eating out?",
        "What's left of our budget?",
        "Magkano pa ang budget sa pamimili?",
        "Magkano pa ang natitira sa kain sa labas?",
      ],
    ],
    [
      "last-paid",
      [
        "Did we pay the rent?",
        "Bayad na ba ang upa?",
        "When was the last payment?",
        "Kailan huling binayaran ang tubig?",
        "Have we paid Meralco this month?",
      ],
    ],
    ["last-bought", ["When did we last buy cooking gas?", "Kailan tayo huling bumili ng gasul?"]],
    [
      "find-receipt",
      ["Where is the Meralco receipt?", "Nasaan ang resibo ng tubig?", "patingin ng huling resibo ng PLDT"],
    ],
  ])("%s", (intent, questions) => {
    for (const question of questions) expect({ question, intent: ask(question)?.intent }).toEqual({ question, intent });
  });
});

describe("what it reads in a question", () => {
  const textOf = (question: string, language: Language = "en") => ask(question, language)?.answer.text;

  it("the dates", () => {
    expect(textOf("What is due this week?")).toBe("Nothing is due from Dec 21 to Dec 27.");
    expect(textOf("What is due next week?")).toBe(
      "2 bills are due from Dec 28 to Jan 3, 2027, ₱2,450.75 in all. 1 bill has no amount yet, so it is not counted.",
    );
    expect(textOf("Ano ang bayarin sa susunod na linggo?", "fil")).toMatch(
      /^2 bill ang babayaran mula Dis 28 hanggang/,
    );
    expect(textOf("what is due on friday")).toBeUndefined();
    expect(textOf("May babayaran ba bukas?", "fil")).toBe("Walang babayaran bukas.");
    expect(textOf("How much did we spend in March?")).toBe("Nothing was spent in March.");
    expect(textOf("How much did we spend in December 2025?")).toBe("Nothing was spent in December 2025.");
    // Bills look forward: this is next January.
    expect(textOf("How much do we need to pay in January?")).toMatch(/is still to pay in January 2027/);
    expect(textOf("How much was the electricity bill in November?")).toBe("Electricity was ₱2,561.90, and it is paid.");
  });

  it("the records, so that a row can be opened", () => {
    expect(ask("When is my electricity bill due?")?.answer.records).toEqual([
      { entity: "billPeriods", id: expect.stringMatching(/_2026-12-28$/) },
    ]);
  });

  it("a company, and all bills that share it", () => {
    const { records, words } = samples.en;
    const [first] = records.bills;
    if (!first) throw new Error("The sample has bills");
    const second = { ...first, id: "second", name: "Electricity, Lola's house" };
    const period = { ...records.periods[2], id: "second_2026-12-29", billId: "second", dueOn: "2026-12-29" };
    const more = {
      ...records,
      bills: [...records.bills, second],
      periods: [...records.periods, period],
    } as typeof records;
    const answer = answerLocally("When is Meralco due?", more, words)?.answer;
    expect(answer?.text).toBe("2 bills fit. Which one do you mean?");
    expect(answer?.records).toHaveLength(2);
    expect(answerLocally("When is Electricity Lola's house due?", more, words)?.answer.text).toMatch(
      /^Electricity, Lola/,
    );
  });
});

it.each([
  "",
  "?",
  "hello",
  "How much did we spend on milk tea?",
  "How much did Marco spend this month?",
  "Why is the electricity bill so high?",
  "What bills are not due?",
  "Which is cheaper, water or electricity?",
  "Should we get a loan?",
  "How much is the gym bill?",
  "How much did we spend this quarter?",
  "Compare groceries this month with last month",
  "Bakit ang mahal ng kuryente?",
  "Pay the Meralco bill",
  "Delete the internet bill",
  "Magkano ang nagastos ni Liza?",
  "I have an electricity bill of 2,450 due on the 28th",
  "Bought groceries for 640 today",
])("does not guess: %s", (question) => {
  expect(ask(question)).toBeNull();
  expect(ask(question, "fil")).toBeNull();
});
