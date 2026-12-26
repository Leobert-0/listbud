import { systemPrompt } from "./prompt.ts";
import {
  type AskRequest,
  answerJsonSchema,
  askReplySchema,
  askRequestSchema,
  type Lookup,
  lookups,
  MAX_ROUNDS,
} from "./schemas.ts";

const TIME_LIMIT_MS = 20_000;
/** Far more than four rounds of lookups need. */
const MAX_BODY = 200_000;

/** What a provider gets. Its words for a conversation and for tools are its own business. */
export type ModelInput = Pick<AskRequest, "question" | "earlier" | "rounds"> & {
  system: string;
  /** Empty when the model has to answer now. */
  lookups: readonly Lookup[];
  /** The JSON Schema of an answer. */
  answer: typeof answerJsonSchema;
};
/** Returns `{ kind: "lookups", calls }` or `{ kind: "answer", answer }`. Nobody trusts it to be right. */
export type AskModel = (input: ModelInput, signal: AbortSignal) => Promise<unknown>;

type Parts = {
  /** Null while no provider is chosen. */
  askModel: AskModel | null;
  /** Counts this call. False when the person used up the day. */
  mayAsk: () => Promise<boolean>;
  log: (facts: { status: number; ms: number; reason?: string }) => void;
  timeLimitMs?: number;
};
type Refusal = "invalid-request" | "not-ready" | "daily-limit" | "too-slow" | "model-failed" | "failed";
const STATUS: Record<Refusal, number> = {
  "invalid-request": 400,
  "daily-limit": 429,
  failed: 500,
  "model-failed": 502,
  "not-ready": 503,
  "too-slow": 504,
};

/** One step of a question: the model asks for lookups, or answers. It stores nothing. */
export async function handleAsk(request: Request, { log, ...parts }: Parts): Promise<Response> {
  const startedAt = Date.now();
  const reply = await answer(request, parts).catch((): Refusal => "failed");
  const reason = typeof reply === "string" ? reply : undefined;
  const status = reason ? STATUS[reason] : 200;
  log({ status, ms: Date.now() - startedAt, ...(reason && { reason }) });
  return Response.json(reason ? { error: reason } : reply, { status });
}

async function answer(
  request: Request,
  { askModel, mayAsk, timeLimitMs = TIME_LIMIT_MS }: Omit<Parts, "log">,
): Promise<object | Refusal> {
  const question = await read(request);
  if (!question) return "invalid-request";
  // Before the count: nobody loses a question to a function that cannot answer.
  if (!askModel) return "not-ready";
  if (!(await mayAsk())) return "daily-limit";

  const { language, categories, ...conversation } = question;
  const mustAnswer = question.rounds.length === MAX_ROUNDS;
  const signal = AbortSignal.timeout(timeLimitMs);
  const input: ModelInput = {
    ...conversation,
    system: systemPrompt({ language, categories }, todayInManila()),
    lookups: mustAnswer ? [] : lookups,
    answer: answerJsonSchema,
  };
  try {
    // A provider that ignores the signal must not keep the person waiting.
    const reply = askReplySchema.safeParse(await Promise.race([askModel(input, signal), whenOver(signal)]));
    if (!reply.success || (mustAnswer && reply.data.kind === "lookups")) return "model-failed";
    return reply.data;
  } catch {
    return signal.aborted ? "too-slow" : "model-failed";
  }
}

async function read(request: Request): Promise<AskRequest | null> {
  const body = await request.text();
  if (request.method !== "POST" || body.length > MAX_BODY) return null;
  try {
    return askRequestSchema.parse(JSON.parse(body));
  } catch {
    return null;
  }
}

const whenOver = (signal: AbortSignal) =>
  new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }));

const todayInManila = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
