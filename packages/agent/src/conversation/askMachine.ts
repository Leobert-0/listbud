import type { AppError, Conversation } from "@listbud/domain";
import { type ActorRefFrom, assign, fromPromise, setup } from "xstate";
import type { AskAnswer } from "../schemas";

/** A question, or its answer. */
export type AskTurn = Conversation["turns"][number];

/** An answer from the device comes at once. A line that flashes for a moment looks like a fault. */
const LOOKING_AFTER_MS = 400;
const SLOW_AFTER_MS = 8000;
/** Older ones are dropped. */
const MAX_TURNS_KEPT = 100;

type AskContext = {
  /** Oldest first. */
  turns: readonly AskTurn[];
  /** Questions that came with the last answer. */
  suggestions: readonly string[];
  error: AppError | null;
};
type AskEvent =
  | { type: "ASK"; question: string }
  /** The last question once more, after a failure. */
  | { type: "RETRY" }
  | { type: "CANCEL" }
  /** Of an answer: what was changed in its form, or that the form was saved or discarded. */
  | { type: "EDIT_ANSWER"; at: string; change: AnswerChange }
  | { type: "CLEAR" }
  /** Undo of CLEAR. */
  | { type: "RESTORE"; turns: readonly AskTurn[] };
type AnswerChange = Partial<Pick<AskTurn, "text" | "records" | "draft">>;
type Answered = { turn: AskTurn; suggestions: readonly string[] };
type Asked = { question: string; earlier: readonly AskTurn[] };

type AskWork = {
  /** The conversation of last time. */
  load(): Promise<readonly AskTurn[]>;
  /** Rejects with an AppError. The signal stops it when somebody cancels. */
  answer(asked: Asked, signal: AbortSignal): Promise<AskAnswer>;
  /** After every answer. An empty list means that the conversation was cleared. */
  save(turns: readonly AskTurn[]): void;
};

const throwUnprovided = async (): Promise<never> => {
  throw new Error("Provide this actor with machine.provide()");
};
const isAppError = (cause: unknown): cause is AppError =>
  typeof cause === "object" && cause !== null && "messageKey" in cause;
const toError = (cause: unknown): AppError =>
  isAppError(cause) ? cause : { code: "unknown", messageKey: "errors:ask.failed", cause, context: "[agent/ask]" };

const now = () => new Date().toISOString();
/** A question that got no answer is dropped when another one comes, and when it is cancelled. */
const answered = (turns: readonly AskTurn[]) => (turns.at(-1)?.role === "user" ? turns.slice(0, -1) : turns);

/** M-21 and the Ask sheet. One conversation, on this device only. */
const askMachine = setup({
  types: { context: {} as AskContext, events: {} as AskEvent },
  actors: {
    load: fromPromise<readonly AskTurn[]>(throwUnprovided),
    answer: fromPromise<Answered, Asked>(throwUnprovided),
  },
  actions: {
    save: (_, _params: { turns: readonly AskTurn[] }) => undefined,
    addQuestion: assign({
      turns: ({ context }, { question }: { question: string }) => [
        ...answered(context.turns),
        { role: "user" as const, text: question, records: [], at: now() },
      ],
    }),
    addAnswer: assign({
      turns: ({ context }, { turn }: Answered) => [...context.turns, turn].slice(-MAX_TURNS_KEPT),
      suggestions: (_, { suggestions }: Answered) => suggestions,
    }),
    setTurns: assign({ turns: (_, { turns }: { turns: readonly AskTurn[] }) => turns, suggestions: [], error: null }),
    editAnswer: assign({
      turns: ({ context }, { at, change }: { at: string; change: AnswerChange }) =>
        context.turns.map((turn) => (turn.role === "assistant" && turn.at === at ? { ...turn, ...change } : turn)),
    }),
    dropQuestion: assign({ turns: ({ context }) => answered(context.turns) }),
    showError: assign({ error: (_, { cause }: { cause: unknown }) => toError(cause) }),
    clearError: assign({ error: null }),
  },
  delays: { looking: LOOKING_AFTER_MS, slow: SLOW_AFTER_MS },
}).createMachine({
  id: "ask",
  initial: "loading",
  context: { turns: [], suggestions: [], error: null },
  states: {
    loading: {
      invoke: {
        src: "load",
        onDone: { target: "idle", actions: { type: "setTurns", params: ({ event }) => ({ turns: event.output }) } },
        // A new conversation works without the old one.
        onError: "idle",
      },
    },
    idle: {},
    answering: {
      entry: "clearError",
      initial: "quiet",
      states: {
        quiet: { after: { looking: "looking" } },
        looking: { after: { slow: "slow" } },
        slow: {},
      },
      invoke: {
        src: "answer",
        input: ({ context: { turns } }) => ({ question: turns.at(-1)?.text ?? "", earlier: turns.slice(0, -1) }),
        onDone: {
          target: "idle",
          actions: [
            { type: "addAnswer", params: ({ event }) => event.output },
            { type: "save", params: ({ context }) => ({ turns: context.turns }) },
          ],
        },
        onError: { target: "failed", actions: { type: "showError", params: ({ event }) => ({ cause: event.error }) } },
      },
      // One question at a time.
      on: { ASK: {}, CLEAR: {}, RESTORE: {}, CANCEL: { target: "idle", actions: "dropQuestion" } },
    },
    failed: { on: { RETRY: "answering" } },
  },
  on: {
    EDIT_ANSWER: {
      actions: [
        { type: "editAnswer", params: ({ event }) => event },
        { type: "save", params: ({ context }) => ({ turns: answered(context.turns) }) },
      ],
    },
    ASK: {
      target: ".answering",
      actions: { type: "addQuestion", params: ({ event }) => ({ question: event.question }) },
    },
    CLEAR: {
      target: ".idle",
      actions: [
        { type: "setTurns", params: { turns: [] } },
        { type: "save", params: { turns: [] } },
      ],
    },
    RESTORE: {
      target: ".idle",
      actions: [
        { type: "setTurns", params: ({ event }) => ({ turns: event.turns }) },
        { type: "save", params: ({ event }) => ({ turns: event.turns }) },
      ],
    },
  },
});

export const createAskMachine = ({ load, answer, save }: AskWork) =>
  askMachine.provide({
    actors: {
      load: fromPromise(load),
      answer: fromPromise(async ({ input, signal }) => {
        const { text, records, draft, suggestions } = await answer(input, signal);
        return { turn: { role: "assistant", text, records, ...(draft && { draft }), at: now() }, suggestions };
      }),
    },
    actions: { save: (_, { turns }) => save(turns) },
  });
export type AskActor = ActorRefFrom<ReturnType<typeof createAskMachine>>;
