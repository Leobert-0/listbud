const MAX_LINES = 200;
const lines: string[] = [];
let toConsole = false;

/** IDs, counts and codes only. Never a name, an amount, a shop, a note or a question. */
export type LogDetail = string | number | Record<string, string | number | boolean>;

/** The app turns the console on in development. The buffer is always filled. */
export function setConsoleLogging(enabled: boolean): void {
  toConsole = enabled;
}

/** The newest lines last, for Settings › About › Debug log. */
export function recentLogLines(): readonly string[] {
  return [...lines];
}

export function log(context: string, detail?: LogDetail): void {
  write("info", context, detail);
}

export function logWarn(context: string, detail?: LogDetail): void {
  write("warn", context, detail);
}

export function logError(context: string, error: unknown): void {
  write("error", context, describeError(error));
}

function write(level: "info" | "warn" | "error", context: string, detail: LogDetail | undefined): void {
  const text = typeof detail === "object" ? JSON.stringify(detail) : String(detail ?? "");
  const line = `${new Date().toISOString()} ${level} ${context} ${text}`.trimEnd();
  lines.push(line);
  if (lines.length > MAX_LINES) lines.shift();
  // biome-ignore lint/suspicious/noConsole: This is the one place that writes to the console.
  if (toConsole) console[level](line);
}

/** An error's message can repeat what a person typed, so only its name and codes are kept. */
function describeError(error: unknown): string {
  if (typeof error !== "object" || error === null) return typeof error;
  const parts = [error instanceof Error ? error.name : ""];
  if ("code" in error) parts.push(String(error.code));
  if ("context" in error) parts.push(String(error.context));
  if ("issues" in error && Array.isArray(error.issues)) parts.push(...error.issues.map(describeIssue));
  if ("cause" in error && error.cause) parts.push(`caused by ${describeError(error.cause)}`);
  return parts.filter(Boolean).join(" ");
}

function describeIssue(issue: { code?: string; path?: PropertyKey[] }): string {
  return `${issue.path?.map(String).join(".") ?? ""}:${issue.code ?? ""}`;
}
