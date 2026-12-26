import "fake-indexeddb/auto";
import {
  type AskRecords,
  askAnswerSchema as agentAnswer,
  askToolCallSchema as agentCall,
  MAX_CALLS as agentCalls,
  MAX_EARLIER as agentEarlier,
  askReplySchema as agentReply,
  MAX_ROUNDS as agentRounds,
  answerRemotely,
} from "@listbud/agent";
import { expenseSchema } from "@listbud/domain";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { type AskModel, handleAsk } from "../functions/ask/handleAsk.ts";
import { openModel } from "../functions/ask/provider.ts";
import {
  askAnswerSchema,
  askReplySchema,
  askToolCallSchema,
  lookups,
  MAX_CALLS,
  MAX_EARLIER,
  MAX_ROUNDS,
} from "../functions/ask/schemas.ts";
import { createFakeProject } from "./fakeProject";
import { rice, TODAY } from "./family";
import { dataOf, openPhone } from "./openPhone";
import { actAs, openTestDb } from "./openTestDb";
import { addPeople, people } from "./people";
import { scriptedModel } from "./scriptedModel";

const question = {
  language: "en",
  question: "How much did we spend on milk tea in March?",
  earlier: [],
  categories: [{ id: "eating-out", kind: "expense", name: "Eating out" }],
  rounds: [],
};
const call = { name: "find_expenses", args: { search: "milk tea" } };
const answer = { text: "Nothing was found.", records: [], draft: null, suggestions: [] };
const round = [{ call, result: { rows: [] } }];

function setUp(reply: unknown = { kind: "answer", answer }) {
  const askModel = vi.fn<AskModel>(async () => reply);
  const mayAsk = vi.fn(async () => true);
  const log = vi.fn();
  const ask = async (body: unknown = question, options: { timeLimitMs?: number } = {}) => {
    const text = typeof body === "string" ? body : JSON.stringify(body);
    const request = new Request("http://fake.project/functions/v1/ask", { method: "POST", body: text });
    const response = await handleAsk(request, { askModel, mayAsk, log, ...options });
    return { status: response.status, body: await response.json() };
  };
  return { ask, askModel, mayAsk, log };
}

describe("the schemas of the function", () => {
  it("are the same as those of the app", () => {
    for (const io of ["input", "output"] as const) {
      expect(z.toJSONSchema(askToolCallSchema, { io })).toEqual(z.toJSONSchema(agentCall, { io }));
      expect(z.toJSONSchema(askAnswerSchema, { io })).toEqual(z.toJSONSchema(agentAnswer, { io }));
      expect(z.toJSONSchema(askReplySchema, { io })).toEqual(z.toJSONSchema(agentReply, { io }));
    }
    expect([MAX_ROUNDS, MAX_CALLS, MAX_EARLIER]).toEqual([agentRounds, agentCalls, agentEarlier]);
    const names = agentCall.options.map(({ shape }) => shape.name.value);
    expect(lookups.map(({ name }) => name)).toEqual(names);
  });
});

describe("one step of a question", () => {
  it("gives the model the rules, the lookups and the conversation", async () => {
    const { ask, askModel } = setUp({ kind: "lookups", calls: [call] });
    expect(await ask({ ...question, language: "fil" })).toEqual({
      status: 200,
      body: { kind: "lookups", calls: [call] },
    });
    const input = askModel.mock.calls[0]?.[0];
    expect(input).toMatchObject({ question: question.question, earlier: [], rounds: [] });
    expect(input?.system).toContain("Reply in Filipino.");
    expect(input?.system).toContain('"id":"eating-out"');
    expect(input?.lookups.map(({ name }) => name)).toContain("find_expenses");
  });

  it("takes no more lookups after four rounds", async () => {
    const { ask, askModel } = setUp({ kind: "lookups", calls: [call] });
    const full = { ...question, rounds: [round, round, round, round] };
    expect(await ask(full)).toEqual({ status: 502, body: { error: "model-failed" } });
    expect(askModel.mock.calls[0]?.[0].lookups).toEqual([]);
    expect((await ask({ ...full, rounds: [...full.rounds, round] })).status).toBe(400);
  });

  it.each([
    ["no JSON", "{"],
    ["no question", { ...question, question: " " }],
    ["a very long question", { ...question, question: "x".repeat(501) }],
    ["a lookup that does not exist", { ...question, rounds: [[{ call: { name: "delete_bill" }, result: null }]] }],
    ["too much of everything", { ...question, rounds: [[{ call, result: "x".repeat(200_000) }]] }],
  ])("refuses %s before it counts", async (_, body) => {
    const { ask, mayAsk } = setUp();
    expect(await ask(body)).toEqual({ status: 400, body: { error: "invalid-request" } });
    expect(mayAsk).not.toHaveBeenCalled();
  });

  it("does not ask the model when the day is used up", async () => {
    const { ask, mayAsk, askModel } = setUp();
    mayAsk.mockResolvedValue(false);
    expect(await ask()).toEqual({ status: 429, body: { error: "daily-limit" } });
    expect(askModel).not.toHaveBeenCalled();
  });

  it.each([
    ["words instead of a reply", "Hello"],
    ["an answer without text", { kind: "answer", answer: { ...answer, text: "" } }],
    ["a lookup that does not exist", { kind: "lookups", calls: [{ name: "delete_bill", args: {} }] }],
  ])("does not pass on %s", async (_, reply) => {
    expect(await setUp(reply).ask()).toEqual({ status: 502, body: { error: "model-failed" } });
  });

  it("stops waiting for a slow model, and hides what went wrong", async () => {
    const { ask, askModel, mayAsk } = setUp();
    askModel.mockReturnValueOnce(new Promise(() => {}));
    expect(await ask(question, { timeLimitMs: 20 })).toEqual({ status: 504, body: { error: "too-slow" } });
    askModel.mockRejectedValueOnce(new Error("the key abc is wrong"));
    expect(await ask()).toEqual({ status: 502, body: { error: "model-failed" } });
    mayAsk.mockRejectedValueOnce(new Error("the database is down"));
    expect(await ask()).toEqual({ status: 500, body: { error: "failed" } });
  });

  it("logs the status and the time, and nothing that was asked", async () => {
    const { ask, log } = setUp();
    await ask();
    await ask("{");
    expect(log.mock.calls.map(([facts]) => facts)).toEqual([
      { status: 200, ms: expect.any(Number) },
      { status: 400, ms: expect.any(Number), reason: "invalid-request" },
    ]);
  });

  it("says that it is not ready while no provider is chosen, and counts nothing", async () => {
    const askModel = openModel(() => undefined);
    expect(askModel).toBeNull();
    const mayAsk = vi.fn(async () => true);
    const request = new Request("http://fake.project/", { method: "POST", body: JSON.stringify(question) });
    const response = await handleAsk(request, { askModel, mayAsk, log: () => {} });
    expect(response.status).toBe(503);
    expect(mayAsk).not.toHaveBeenCalled();
  });
});

describe("the daily limit", () => {
  let db: Awaited<ReturnType<typeof openTestDb>>;
  beforeAll(async () => {
    db = await openTestDb();
    await addPeople(db);
  }, 30_000);

  it("is a hundred calls for each person", async () => {
    const { askModel, log } = setUp();
    const askAs = async (person: string) => {
      const mayAsk = async () => {
        const { rows } = await actAs(db, person, (tx) =>
          tx.query<{ allowed: boolean }>("select public.use_ask_quota() as allowed"),
        );
        return rows[0]?.allowed === true;
      };
      const request = new Request("http://fake.project/", { method: "POST", body: JSON.stringify(question) });
      return (await handleAsk(request, { askModel, mayAsk, log })).status;
    };
    for (let count = 0; count < 100; count += 1) expect(await askAs(people.member)).toBe(200);
    expect(await askAs(people.member)).toBe(429);
    expect(await askAs(people.owner)).toBe(200);
  });
});

describe("from a phone to the function and back", () => {
  const signal = new AbortController().signal;
  /** Only what this test needs of the texts. */
  const words = { t: ((key: string) => key) as never, language: "en" as const, today: TODAY };

  it("answers from the records of the phone", async () => {
    const seen: unknown[] = [];
    const project = await createFakeProject({
      askModel: async (input, limit) => {
        seen.push(input.rounds);
        return scriptedModel(input, limit);
      },
    });
    const phone = openPhone(project);
    dataOf(await phone.account.createAccount({ email: "ana@example.com", password: "long-enough" }));
    dataOf(await phone.records.households.create({ name: "Cruz", displayName: "Ana" }));
    dataOf(
      await phone.records.expenses.save({ ...rice, merchant: "Milk tea", amountCentavos: 145_00, note: "a secret" }),
    );
    const expenses = dataOf(await phone.records.expenses.list({})).map((expense) => expenseSchema.parse(expense));
    const records: AskRecords = {
      today: TODAY,
      expenses,
      bills: [],
      periods: [],
      payments: [],
      budgets: [],
      receipts: [],
      categories: [{ id: "groceries", kind: "expense", name: "Groceries" }],
    };
    const asked = { question: "How much was the milk tea?", earlier: [] };
    const answered = dataOf(await answerRemotely(asked, { records, words, callAsk: phone.ask, signal }));
    expect(answered).toEqual({
      intent: "find_expenses",
      answer: {
        text: "You spent ₱145.00 on milk tea.",
        records: [{ entity: "expenses", id: expenses[0]?.id }],
        draft: null,
        suggestions: [],
      },
    });
    expect(seen).toHaveLength(2);
    expect(JSON.stringify(seen)).not.toContain("a secret");
  }, 30_000);

  it("says why there is no answer", async () => {
    const codeOf = async (phone: ReturnType<typeof openPhone>) => {
      const result = await phone.ask(question, signal);
      return result.ok ? "ok" : result.error.code;
    };
    const project = await createFakeProject();
    const phone = openPhone(project);
    expect(await codeOf(phone)).toBe("not-signed-in");
    dataOf(await phone.account.createAccount({ email: "ana@example.com", password: "long-enough" }));
    expect(await codeOf(phone)).toBe("not-found"); // no provider
    phone.network.connected = false;
    expect(await codeOf(phone)).toBe("offline");
  }, 30_000);
});
