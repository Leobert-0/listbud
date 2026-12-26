import type { PhotoQueue } from "@listbud/data";
import { err, logError, ok, type Receipt, type Result } from "@listbud/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isOffline, toAppError } from "./errors";

const BUCKET = "receipts";
/** After so many, the run ends and the next one begins, so that a new record does not wait for a hundred photos. */
const MOST_IN_A_RUN = 10;

export type PhotoSize = "full" | "small";
/** The photos on this device. */
export type PhotoStore = {
  /** Null when it is not on this device. */
  read(receiptId: string, size: PhotoSize): Promise<Blob | null>;
  write(receiptId: string, size: PhotoSize, photo: Blob): Promise<void>;
};

type Place = Pick<Receipt, "id" | "householdId" | "capturedAt" | "mimeType">;

/** The first folder decides who may read it. Without the year, one folder would have every photo. */
export function photoPath({ id, householdId, capturedAt, mimeType }: Place, size: PhotoSize): string {
  const ending = size === "small" ? "thumb.jpg" : mimeType === "application/pdf" ? "pdf" : "jpg";
  return `${householdId}/${new Date(capturedAt).getUTCFullYear()}/${id}.${ending}`;
}

type StorageError = {
  message: string;
  status?: number | undefined;
  statusCode?: string | undefined;
  originalError?: unknown;
};

/** Storage often answers with 400 and has the real number in the text. */
const statusOf = ({ status, statusCode }: StorageError): number => Number(statusCode) || status || 0;
const causeOf = (error: StorageError): unknown => error.originalError ?? error;

type SendParts = {
  supabase: SupabaseClient;
  queue: PhotoQueue;
  photos: PhotoStore;
  householdId: string;
  /** Asked before every photo: the phone can leave the Wi-Fi meanwhile. */
  mayUpload: () => Promise<boolean>;
};

/** One at a time. Throws when the run has to stop; what was sent until then counts. */
export async function sendPhotos({ supabase, queue, photos, householdId, mayUpload }: SendParts) {
  const result = { sent: 0, failed: 0, hasMore: false };
  const waiting = await queue.waiting(householdId);
  for (const receipt of waiting) {
    if (result.sent === MOST_IN_A_RUN) return { ...result, hasMore: true };
    if (!(await mayUpload())) return result;
    const full = await photos.read(receipt.id, "full");
    if (!full) {
      // After a backup was restored, the records are here and the photos are not.
      await queue.done(receipt.id);
      continue;
    }
    // The small one first, so that a photo that is there always has both.
    const small = receipt.mimeType === "application/pdf" ? null : await photos.read(receipt.id, "small");
    const isSent =
      (!small || (await upload(supabase, photoPath(receipt, "small"), small, "image/jpeg"))) &&
      (await upload(supabase, photoPath(receipt, "full"), full, receipt.mimeType));
    if (isSent) {
      await queue.done(receipt.id);
      result.sent += 1;
    } else result.failed += 1;
  }
  return result;
}

/** Safe to repeat: a photo never changes, so one that is there already came from an earlier attempt. */
async function upload(supabase: SupabaseClient, path: string, photo: Blob, contentType: string): Promise<boolean> {
  const body = photo.type === contentType ? photo : new Blob([photo], { type: contentType });
  const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType, upsert: false });
  if (!error || statusOf(error) === 409) return true;
  const status = statusOf(error);
  if (status === 0 || status === 401 || status === 429 || status >= 500) throw causeOf(error);
  // One that the server does not take must not hold up the others.
  logError("[sync/photos.upload]", { code: String(status) });
  return false;
}

/** Fetches a photo that another phone took. */
export async function fetchPhoto(supabase: SupabaseClient, receipt: Place, size: PhotoSize): Promise<Result<Blob>> {
  const context = "[sync/photos.fetch]";
  const { data, error } = await supabase.storage.from(BUCKET).download(photoPath(receipt, size));
  if (!error) return ok(data);
  if (statusOf(error) === 404) return err({ code: "not-found", messageKey: "errors:files.notSent", context });
  const cause = causeOf(error);
  if (isOffline(cause)) return err({ code: "offline", messageKey: "errors:files.needsConnection", cause, context });
  return err(toAppError(cause, context));
}
