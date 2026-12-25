import type { Repositories } from "@listbud/data";
import type { FileStore } from "@listbud/device";
import { logError, type Receipt, type ReceiptInput, type Result } from "@listbud/domain";
import { type PreparedReceipt, thumbnailId } from "@listbud/receipts";

type Stores = { files: FileStore; receipts: Repositories["receipts"] };
type Details = Pick<ReceiptInput, "id" | "kind" | "capturedAt"> & Partial<Pick<ReceiptInput, "linkedTo">>;

/** The files first and the record last, so a record always has its photo. Trying again with the same ID is safe. */
export async function saveReceipt(
  { files, receipts }: Stores,
  { file, thumbnail, ...facts }: PreparedReceipt,
  details: Details,
): Promise<Result<Receipt>> {
  const announced = await receipts.announce(details.id, new Date());
  if (!announced.ok) return announced;
  const written = await files.put(details.id, file);
  if (!written.ok) return written;
  if (thumbnail) {
    const small = await files.put(thumbnailId(details.id), thumbnail);
    if (!small.ok) return small;
  }
  return receipts.create({ linkedTo: null, ...details, ...facts, sizeBytes: file.size });
}

/** Another window of the app may be saving right now. */
const STILL_SAVING_MS = 60 * 60 * 1000;

/** Deletes the files of receipts that were never finished, because the app was closed while it saved them. */
export async function deleteLeftOverFiles({ files, receipts }: Stores, now: Date): Promise<void> {
  const leftOver = await receipts.leftOver(new Date(now.getTime() - STILL_SAVING_MS));
  if (!leftOver.ok) return logError("[web/deleteLeftOverFiles]", leftOver.error);
  for (const id of leftOver.data) {
    const results = [await files.delete(id), await files.delete(thumbnailId(id))];
    // A file that could not be deleted is tried again at the next start.
    if (results.every(({ ok }) => ok)) await receipts.forget(id);
  }
}
