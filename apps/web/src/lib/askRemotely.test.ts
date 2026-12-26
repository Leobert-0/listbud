import { type AskStep, type AskTurn, answerRemotely, type CallAsk } from "@listbud/agent";
import { err, ok } from "@listbud/domain";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { askSample } from "@/test/askSample";

let sample: Awaited<ReturnType<typeof askSample>>;
beforeAll(async () => {
  sample = await askSample("en");
});

const answer = (text: string, more: object = {}) => ({
  kind: "answer",
  answer: { text, records: [], draft: null, suggestions: [], ...more },
});
const look = (...calls: object[]) => ({ kind: "lookups", calls });
const bills = (search: string) => ({ name: "list_bills", args: { search } });

/** A model that says these things, one after the other. The last one is repeated. */
function askWith(question: string, replies: readonly unknown[], earlier: readonly AskTurn[] = []) {
  const steps: AskStep[] = [];
  const callAsk = vi.fn<CallAsk>(async (step) => {
    steps.push(step);
    return ok(replies[Math.min(steps.length, replies.length) - 1]);
  });
  const signal = new AbortController().signal;
  return { steps, answered: answerRemotely({ question, earlier }, { ...sample, callAsk, signal }) };
}
async function textOf(question: string, replies: readonly unknown[]) {
  const answered = await askWith(question, replies).answered;
  return answered.ok ? answered.data.answer.text : answered.error.code;
}

describe("the lookups of the model", () => {
  it("run on this device, and their results go back with the next step", async () => {
    const { steps, answered } = askWith("Is Meralco dearer now?", [
      look(bills("Meralco"), { name: "get_budget", args: { month: "2026-12" } }),
      answer("Electricity is ₱2,450.75."),
    ]);
    expect(await answered).toMatchObject({
      ok: true,
      data: { intent: "get_budget", answer: { text: "Electricity is ₱2,450.75." } },
    });
    expect(steps[0]).toMatchObject({ language: "en", question: "Is Meralco dearer now?", rounds: [] });
    expect(steps[0]?.categories).toContainEqual({ id: "electricity", kind: "bill", name: "Electricity" });
    expect(steps[1]?.rounds[0]?.map(({ result }) => "name" in result && result.name)).toEqual([
      "list_bills",
      "get_budget",
    ]);
  });

  it("stop after four rounds, and what was found is shown", async () => {
    const { steps, answered } = askWith("Is Meralco dearer now?", [look(bills("Meralco"))]);
    expect(await answered).toMatchObject({
      ok: true,
      data: { answer: { text: "Electricity is due Dec 28. The amount is ₱2,450.75." } },
    });
    expect(steps.map(({ rounds }) => rounds.length)).toEqual([0, 1, 2, 3, 4]);
  });

  it("may be wrong once: the model hears about it", async () => {
    const wrong = { name: "get_spending", args: { from: "2026-12-01", to: "2026-12-31", categoryId: "milk-tea" } };
    const { steps, answered } = askWith("Milk tea?", [look(wrong), answer("There is no such category.")]);
    expect((await answered).ok).toBe(true);
    expect(steps[1]?.rounds[0]?.[0]?.result).toEqual({ error: "There is no such category." });
  });

  it("send the last ten turns, and no records or forms with them", async () => {
    const earlier = Array.from({ length: 12 }, (_, index) => ({
      role: index % 2 ? ("assistant" as const) : ("user" as const),
      text: `turn ${index}`,
      records: [{ entity: "bills" as const, id: "one" }],
      at: "2026-12-25T00:00:00.000Z",
    }));
    const { steps, answered } = askWith("And water?", [answer("Which month?")], earlier);
    await answered;
    expect(steps[0]?.earlier).toHaveLength(10);
    expect(steps[0]?.earlier[0]).toEqual({ role: "user", text: "turn 2" });
  });
});

describe("an answer of the model", () => {
  it("is not shown with an amount that is not in the records", async () => {
    expect(await textOf("Is Meralco dearer now?", [look(bills("Meralco")), answer("It is ₱9,999.00.")])).toBe(
      "Electricity is due Dec 28. The amount is ₱2,450.75.",
    );
    expect(await textOf("Is it dear?", [answer("It is ₱9,999.00.")])).toBe("invalid-data");
  });

  it("is not shown when it is something else than an answer", async () => {
    expect(await textOf("Is it dear?", ["Hello"])).toBe("invalid-data");
    expect(await textOf("Is it dear?", [look({ name: "delete_bill", args: {} })])).toBe("invalid-data");
  });

  it("gets fixed words with a form, and a category that exists", async () => {
    const draft = { kind: "expense", merchant: "Jollibee", categoryId: "food", amountCentavos: 350_00, spentOn: null };
    const { answered } = askWith("Lunch cost us 350", [answer("I saved it.", { draft })]);
    expect(await answered).toMatchObject({
      ok: true,
      data: {
        intent: "draft",
        answer: { text: "Check this expense, then save it.", draft: { ...draft, categoryId: "" } },
      },
    });
  });

  it("points to a bill that is there already", async () => {
    const draft = {
      kind: "bill",
      name: "Electricity",
      categoryId: "electricity",
      amountCentavos: 2500_00,
      dueOn: null,
    };
    expect(await textOf("Meralco sent 2500", [answer("Here.", { draft })])).toMatch(
      /^Electricity is already one of your bills\./,
    );
  });
});

it("hands on why the server did not answer", async () => {
  const callAsk: CallAsk = async () =>
    err({ code: "limit-reached", messageKey: "errors:ask.failed", context: "[test]" });
  const signal = new AbortController().signal;
  const result = await answerRemotely({ question: "Why?", earlier: [] }, { ...sample, callAsk, signal });
  expect(!result.ok && result.error.code).toBe("limit-reached");
});
