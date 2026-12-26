import type { ErrorKey } from "@listbud/i18n";

export type AppErrorCode =
  | "cancelled"
  | "permission-denied"
  | "not-found"
  | "device-unavailable"
  | "offline"
  | "not-signed-in"
  | "conflict"
  | "invalid-data"
  | "storage-full"
  | "limit-reached"
  | "unknown";
export type AppError = { code: AppErrorCode; messageKey: ErrorKey; cause?: unknown; context: string };
export type Result<T, E extends AppError = AppError> = { ok: true; data: T } | { ok: false; error: E };
export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const err = (error: AppError): Result<never> => ({ ok: false, error });
