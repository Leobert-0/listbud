import type { FileStore } from "@listbud/device";
import { thumbnailId } from "@listbud/receipts";
import type { PhotoSize, PhotoStore } from "@listbud/sync";

/** The name of a photo in the file store. */
export const fileIdOf = (receiptId: string, size: PhotoSize): string =>
  size === "small" ? thumbnailId(receiptId) : receiptId;

/** The photos of this device as files that can be sent. */
export function createPhotoStore(files: FileStore): PhotoStore {
  return {
    async read(receiptId, size) {
      const found = await files.url(fileIdOf(receiptId, size));
      if (!found.ok) {
        if (found.error.code === "not-found") return null;
        throw found.error;
      }
      try {
        return await (await fetch(found.data)).blob();
      } finally {
        if (found.data.startsWith("blob:")) URL.revokeObjectURL(found.data);
      }
    },
    async write(receiptId, size, photo) {
      const written = await files.put(fileIdOf(receiptId, size), photo);
      if (!written.ok) throw written.error;
    },
  };
}
