import { err, logError, type Result } from "@listbud/domain";

const isQuotaError = (cause: unknown): boolean => cause instanceof Error && cause.name === "QuotaExceededError";

export function fileError(cause: unknown, context: string): Result<never> {
  logError(context, cause);
  if (isQuotaError(cause)) return err({ code: "storage-full", messageKey: "errors:files.storageFull", cause, context });
  return err({ code: "unknown", messageKey: "errors:files.failed", cause, context });
}

export function fileMissing(context: string): Result<never> {
  return err({ code: "not-found", messageKey: "errors:files.missing", context });
}
