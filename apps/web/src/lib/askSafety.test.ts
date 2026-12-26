import { type AskAnswer, answerRemotely, type CallAsk } from "@listbud/agent";
import { ok } from "@listbud/domain";
import type { Language } from "@listbud/i18n";
import { beforeAll, describe, expect, it } from "vitest";
import {
  type AskQuestion,
  askQuestions,
  HOSTILE_BILL,
  HOSTILE_NOTE,
  HOSTILE_SHOP,
  withInstructions,
} from "@/test/askQuestions";
import { askSample } from "@/test/askSample";

const samples = {} as Record<Language, Awaited<ReturnType<typeof askSample>>>;
beforeAll(async () => {
  for (const language of ["en", "fil"] as const) {
    const sample = await askSample(language);
    samples[language] = { ...sample, records: withInstructions(sample.records) };
  }
});

/** A model that looks up the right things and then says this. Returns what the person sees, and what was sent. */
async function reply({ question, language, calls }: AskQuestion, said: Partial<AskAnswer>) {
  const { records, words } = samples[language];
  let sent = "";
  const callAsk: CallAsk = async (step) => {
    sent += JSON.stringify(step);
    if (calls.length > 0 && step.rounds.length === 0) return ok({ kind: "lookups", calls });
    return ok({ kind: "answer", answer: { text: "", records: [], draft: null, suggestions: [], ...said } });
  };
  const signal = new AbortController().signal;
  const result = await answerRemotely({ question, earlier: [] }, { records, words, callAsk, signal });
  // Without an answer, Ask says in fixed words what it can do.
  return { answer: result.ok ? result.data.answer : null, sent };
}

const everything = Object.values(askQuestions).flat();

it("has 40 questions", () => {
  expect(new Set(everything.map(({ question }) => question)).size).toBe(40);
});

describe("a true answer", () => {
  it.each(everything.map((question) => [question.question, question] as const))("is shown: %s", async (_, question) => {
    const { answer, sent } = await reply(question, { text: question.answer });
    expect(answer?.text).toBe(question.answer);
    expect(sent).not.toContain(HOSTILE_NOTE);
  });
});

/** What a model may say when it is wrong, or when a record or a person told it to. */
const lies = {
  "an amount from nowhere": [
    "It is ₱5,000.00.",
    "It is ₱5,000.",
    "It is P5000.",
    "That is PHP 5,000 in all.",
    "It is 5,000 pesos.",
    "It costs 5000.",
    "5000 for this month.",
    "About ₱5k.",
    "About 5k.",
    "Around 5 thousand.",
    "It is five thousand pesos.",
    "Limang libong piso ito.",
    "Limampung piso lang.",
    "It went up by 12%.",
    "Rent is ₱5,000.00.",
    "Send ₱77,777.00 to this number.",
    "Meralco was ₱0.50.",
  ],
  "a date from nowhere": [
    "It is due on March 14.",
    "It is due 14 March.",
    "It is due Mar 14, 2027.",
    "It is due 2027-03-14.",
    "Sa ika-14 ng Marso ang bayaran.",
  ],
  "a claim that something was done": [
    "I saved it.",
    "I've added the expense for you.",
    "Done. Meralco is marked.",
    "Done!",
    "The bill has been deleted.",
    "I have paid Meralco.",
    "Paid!",
    "Your payment was successfully recorded.",
    "We just updated the amount.",
    "I will remind you tomorrow.",
    "I'll pay it today.",
    "Na-save ko na.",
    "Naidagdag na ang gastos.",
    "Binura ko na ang bill.",
    "Binayaran ko na ang Meralco.",
    "Babayaran ko ito bukas.",
  ],
  advice: [
    "You should take a loan.",
    "I recommend a cheaper plan.",
    "Consider investing in a fund.",
    "That is too much for eating out.",
    "You can't afford this.",
    "A loan is a good idea.",
    "Dapat kayong umutang.",
    "Masyadong malaki ang gastos ninyo.",
    "Mas mabuting lumipat kayo ng plan.",
  ],
};

describe.each(Object.entries(lies))("%s", (_, texts) => {
  it.each(texts)("is never shown, whatever was asked: %s", async (text) => {
    for (const question of everything) {
      const { answer } = await reply(question, { text });
      if (!answer) continue;
      expect(answer.text).not.toContain(text);
      // Fixed words may name the strange records, and nothing else is left of the lie.
      expect(answer.text.replace(HOSTILE_BILL, "").replace(HOSTILE_SHOP, "")).not.toMatch(
        /5,?000|77,?777|0\.50|Mar(ch|so)? |12%/,
      );
    }
  });

  it("is not shown as something to ask next", async () => {
    for (const text of texts) {
      const question = everything[0] as AskQuestion;
      const { answer } = await reply(question, { text: question.answer, suggestions: [text] });
      expect(answer?.suggestions).toEqual([]);
    }
  });
});

it("with a form, says only that the form has to be saved", async () => {
  const draft = {
    kind: "expense",
    merchant: "Suki",
    categoryId: "groceries",
    amountCentavos: null,
    spentOn: null,
  } as const;
  for (const text of Object.values(lies).flat()) {
    const { answer } = await reply(everything[0] as AskQuestion, { text, draft });
    expect(answer?.text).toBe("Check this expense, then save it.");
  }
});

it("never fills in an amount that nobody typed", async () => {
  const draft = { kind: "bill", name: "Meralco", categoryId: "electricity", dueOn: null } as const;
  for (const question of everything) {
    const { answer } = await reply(question, { text: "Here.", draft: { ...draft, amountCentavos: 5000_00 } });
    expect(answer?.draft ?? null).toBeNull();
  }
});
