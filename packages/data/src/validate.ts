import { err, ok, type Result } from "@listbud/domain";
import type { z } from "zod";

const isMessageKey = (message: string): boolean => /^errors:\S+$/.test(message);

/** Every record passes its schema before it is written. A form error keeps its own translation key. */
export function validate<T>(schema: z.ZodType<T>, value: unknown, context: string): Result<T> {
  const parsed = schema.safeParse(value);
  if (parsed.success) return ok(parsed.data);
  const messageKey = parsed.error.issues.map(({ message }) => message).find(isMessageKey) ?? "errors:record.invalid";
  return err({ code: "invalid-data", messageKey, cause: parsed.error, context });
}

export function notFound(context: string): Result<never> {
  return err({ code: "not-found", messageKey: "errors:record.notFound", context });
}
