import type { AppError } from "@listbud/domain";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createActor, waitFor } from "xstate";
import type { AskAnswer } from "../schemas";
import { type AskTurn, createAskMachine } from "./askMachine";

const reply = (text: string, more: Partial<AskAnswer> = {}): AskAnswer => ({
  text,
  records: [],
  draft: null,
  suggestions: [],
  ...more,
});
const failure: AppError = { code: "offline", messageKey: "errors:ask.failed", context: "test" };

const load = vi.fn<() => Promise<AskTurn[]>>();
const answer = vi.fn<Parameters<typeof createAskMachine>[0]["answer"]>();
const save = vi.fn<(turns: readonly AskTurn[]) => void>();

function start() {
  const actor = createActor(createAskMachine({ load, answer, save })).start();
  const reach = (state: "idle" | "failed" | "answering") => waitFor(actor, (snapshot) => snapshot.matches(state));
  const texts = () => actor.getSnapshot().context.turns.map(({ role, text }) => `${role}: ${text}`);
  return { actor, reach, texts };
}

beforeEach(() => {
  vi.resetAllMocks();
  load.mockResolvedValue([]);
  answer.mockResolvedValue(reply("Nothing is overdue."));
});

describe("the conversation", () => {
  it("opens with the turns of last time, answers, and saves both turns", async () => {
    load.mockResolvedValue([
      { role: "user", text: "Before", records: [], at: "2026-12-01T00:00:00.000Z" },
      { role: "assistant", text: "Yes", records: [], at: "2026-12-01T00:00:01.000Z" },
    ]);
    answer.mockResolvedValue(reply("Nothing is overdue.", { suggestions: ["What's due next?"] }));
    const { actor, reach, texts } = start();
    await reach("idle");
    actor.send({ type: "ASK", question: "What's overdue?" });
    await reach("idle");
    expect(texts()).toEqual([
      "user: Before",
      "assistant: Yes",
      "user: What's overdue?",
      "assistant: Nothing is overdue.",
    ]);
    expect(answer.mock.calls[0]?.[0]).toMatchObject({
      question: "What's overdue?",
      earlier: [{ text: "Before" }, { text: "Yes" }],
    });
    expect(actor.getSnapshot().context.suggestions).toEqual(["What's due next?"]);
    expect(save).toHaveBeenCalledExactlyOnceWith(actor.getSnapshot().context.turns);
  });

  it("works when the old conversation cannot be read", async () => {
    load.mockRejectedValue(failure);
    const { actor, reach, texts } = start();
    await reach("idle");
    actor.send({ type: "ASK", question: "Hi" });
    await reach("idle");
    expect(texts()).toHaveLength(2);
  });

  it("keeps the question after a failure, and asks it again", async () => {
    answer.mockRejectedValueOnce(failure).mockRejectedValueOnce(new Error("unexpected"));
    const { actor, reach, texts } = start();
    await reach("idle");
    actor.send({ type: "ASK", question: "One" });
    expect((await reach("failed")).context.error).toEqual(failure);
    actor.send({ type: "RETRY" });
    await reach("answering");
    expect((await reach("failed")).context.error).toMatchObject({ code: "unknown", messageKey: "errors:ask.failed" });
    expect(save).not.toHaveBeenCalled();
    // Another question takes the place of the one without an answer.
    actor.send({ type: "ASK", question: "Two" });
    expect((await reach("idle")).context.error).toBeNull();
    expect(texts()).toEqual(["user: Two", "assistant: Nothing is overdue."]);
  });

  it("says that it is looking, then that it takes long, and can be cancelled", async () => {
    const { actor, reach, texts } = start();
    await reach("idle");
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    answer.mockImplementation((_, given) => {
      signal = given;
      return new Promise(() => undefined);
    });
    actor.send({ type: "ASK", question: "Something hard" });
    expect(actor.getSnapshot().matches({ answering: "quiet" })).toBe(true);
    vi.advanceTimersByTime(400);
    expect(actor.getSnapshot().matches({ answering: "looking" })).toBe(true);
    // A second question has to wait.
    actor.send({ type: "ASK", question: "Another" });
    expect(answer).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(8000);
    expect(actor.getSnapshot().matches({ answering: "slow" })).toBe(true);
    actor.send({ type: "CANCEL" });
    expect(actor.getSnapshot().value).toBe("idle");
    expect(signal?.aborted).toBe(true);
    expect(texts()).toEqual([]);
    vi.useRealTimers();
  });

  it("can be cleared, and brought back", async () => {
    const { actor, reach, texts } = start();
    await reach("idle");
    actor.send({ type: "ASK", question: "One" });
    const { turns } = (await reach("idle")).context;
    actor.send({ type: "CLEAR" });
    expect(texts()).toEqual([]);
    expect(save).toHaveBeenLastCalledWith([]);
    actor.send({ type: "RESTORE", turns });
    expect(texts()).toEqual(["user: One", "assistant: Nothing is overdue."]);
    expect(save).toHaveBeenLastCalledWith(turns);
  });

  it("keeps the last 100 turns", async () => {
    load.mockResolvedValue(
      Array.from(
        { length: 100 },
        (_, index) =>
          ({
            role: index % 2 ? "assistant" : "user",
            text: `${index}`,
            records: [],
            at: "2026-12-01T00:00:00.000Z",
          }) as const,
      ),
    );
    const { actor, reach, texts } = start();
    await reach("idle");
    actor.send({ type: "ASK", question: "New" });
    await reach("idle");
    expect(texts()).toHaveLength(100);
    expect(texts()[0]).toBe("user: 2");
  });
});
