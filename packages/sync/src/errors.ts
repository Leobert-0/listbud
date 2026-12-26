import { type AppError, type AppErrorCode, logWarn } from "@listbud/domain";

type MessageKey = AppError["messageKey"];
type Known = readonly [AppErrorCode, MessageKey];

/** What the server says, and what the person can do about it. Codes only: messages change and are in English. */
const KNOWN: Readonly<Record<string, Known>> = {
  invalid_credentials: ["not-signed-in", "errors:account.wrong"],
  email_not_confirmed: ["not-signed-in", "errors:account.notConfirmed"],
  user_already_exists: ["conflict", "errors:account.exists"],
  email_exists: ["conflict", "errors:account.exists"],
  weak_password: ["invalid-data", "errors:account.weakPassword"],
  same_password: ["invalid-data", "errors:account.samePassword"],
  otp_expired: ["invalid-data", "errors:account.wrongCode"],
  over_email_send_rate_limit: ["unknown", "errors:account.tooMany"],
  over_request_rate_limit: ["unknown", "errors:account.tooMany"],
  email_address_not_authorized: ["unknown", "errors:account.emailNotSent"],
  session_not_found: ["not-signed-in", "errors:account.signInAgain"],
  session_expired: ["not-signed-in", "errors:account.signInAgain"],
  refresh_token_not_found: ["not-signed-in", "errors:account.signInAgain"],
  PGRST301: ["not-signed-in", "errors:account.signInAgain"],
  PGRST303: ["not-signed-in", "errors:account.signInAgain"],
  "42501": ["permission-denied", "errors:account.notAllowed"],
  P0002: ["not-found", "errors:inviteCode.notValid"],
  P0001: ["conflict", "errors:household.needsOwner"],
};

const textOf = (error: object, field: string): string => String((error as Record<string, unknown>)[field] ?? "");

/** No answer at all. The two parts of the client say it in different ways. */
export function isOffline(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  if (error instanceof TypeError || textOf(error, "name") === "AuthRetryableFetchError") return true;
  return textOf(error, "code") === "" && /^(TypeError|FetchError|AbortError)/.test(textOf(error, "message"));
}

const isAppError = (cause: unknown): cause is AppError =>
  typeof cause === "object" && cause !== null && "messageKey" in cause && "code" in cause;

export function toAppError(cause: unknown, context: string): AppError {
  if (isAppError(cause)) return cause;
  if (isOffline(cause)) return { code: "offline", messageKey: "errors:network.offline", cause, context };
  const serverCode = typeof cause === "object" && cause !== null ? textOf(cause, "code") : "";
  const [code, messageKey] = KNOWN[serverCode] ?? (["unknown", "errors:network.failed"] as const);
  logWarn(context, serverCode === "" ? "no code" : serverCode);
  return { code, messageKey, cause, context };
}

/** The server library returns plain objects. This one can be thrown. */
export const asError = ({ message, code }: { message: string; code?: string }): Error =>
  Object.assign(new Error(message), { code: code ?? "" });
