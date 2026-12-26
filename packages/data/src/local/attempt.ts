import { type AppError, err, logError, ok, type Result } from "@listbud/domain";

/** Thrown inside a transaction, because only an error undoes what the transaction already wrote. */
class RecordError extends Error {
  readonly appError: AppError;
  constructor(appError: AppError) {
    super(appError.code);
    this.name = "RecordError";
    this.appError = appError;
  }
}

/** The data, or an error that attempt() turns back into the same result. */
export function dataOf<T>(result: Result<T>): T {
  if (!result.ok) throw new RecordError(result.error);
  return result.data;
}

/** Every method of a local repository runs in this, so that none of them ever throws. */
export async function attempt<T>(context: string, work: () => PromiseLike<T>): Promise<Result<T>> {
  try {
    return ok(await work());
  } catch (cause) {
    if (cause instanceof RecordError) return err(cause.appError);
    logError(context, cause);
    return isStorageFull(cause)
      ? err({ code: "storage-full", messageKey: "errors:files.storageFull", cause, context })
      : err({ code: "unknown", messageKey: "errors:database.failed", cause, context });
  }
}

/** Some browsers hide the real reason inside an AbortError. Android first says UnknownError, with the reason in words. */
function isStorageFull(cause: unknown): boolean {
  if (typeof cause !== "object" || cause === null) return false;
  if ("name" in cause && cause.name === "QuotaExceededError") return true;
  if ("message" in cause && String(cause.message).includes("FILE_ERROR_NO_SPACE")) return true;
  return "inner" in cause && isStorageFull(cause.inner);
}
