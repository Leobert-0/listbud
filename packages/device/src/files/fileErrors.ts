import { err, logError, type Result } from "@listbud/domain";

/** What the file plugin says when it cannot make a folder. It is asked to make it, so there is no space for one. */
const NO_FOLDER = "OS-PLUG-FILE-0011";

/** A browser has a name for it. Android only has the words of the system in the message. */
export function isStorageFull(cause: unknown): boolean {
  if (!(cause instanceof Error)) return false;
  if (cause.name === "QuotaExceededError" || cause.message.includes("ENOSPC")) return true;
  return "code" in cause && cause.code === NO_FOLDER;
}

export function fileError(cause: unknown, context: string): Result<never> {
  logError(context, cause);
  if (isStorageFull(cause))
    return err({ code: "storage-full", messageKey: "errors:files.storageFull", cause, context });
  return err({ code: "unknown", messageKey: "errors:files.failed", cause, context });
}

export function fileMissing(context: string): Result<never> {
  return err({ code: "not-found", messageKey: "errors:files.missing", context });
}
