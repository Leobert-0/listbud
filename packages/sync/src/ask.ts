import { type AppErrorCode, err, ok, type Result } from "@listbud/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isOffline } from "./errors";

/** The server gives up after 20 seconds. This is for a connection that is lost on the way. */
const TIME_LIMIT_MS = 25_000;
const context = "[sync/ask]";

/** One step of a question for the Edge Function. Its reply is checked where it is used. */
export type Ask = (step: Record<string, unknown>, signal: AbortSignal) => Promise<Result<unknown>>;

export const createAsk =
  (supabase: SupabaseClient): Ask =>
  async (body, signal) => {
    const { data, error } = await supabase.functions.invoke("ask", { body, signal, timeout: TIME_LIMIT_MS });
    if (!error) return ok(data);
    if (error.name === "FunctionsFetchError" && !signal.aborted && isOffline(error.context)) {
      return err({ code: "offline", messageKey: "errors:network.offline", cause: error, context });
    }
    return err({ code: codeOf(error.context), messageKey: "errors:ask.failed", cause: error, context });
  };

/** The table of what the function answers is in architecture.md, Ask. */
function codeOf(response: unknown): AppErrorCode {
  const status = response instanceof Response ? response.status : 0;
  if (status === 429) return "limit-reached";
  if (status === 401) return "not-signed-in";
  // Not online, or without an AI provider: no question gets an answer.
  return status === 404 || status === 503 ? "not-found" : "unknown";
}
