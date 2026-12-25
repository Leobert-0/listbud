import { ok } from "@homeledger/domain";
import { fileError, fileMissing } from "./fileErrors";
import type { BlobStorage, FileStore } from "./types";

export function createBlobFileStore(storage: BlobStorage): FileStore {
  return {
    async put(id, blob) {
      try {
        await storage.put(id, blob);
        return ok(undefined);
      } catch (cause) {
        return fileError(cause, "[device/files.put]");
      }
    },
    async url(id) {
      try {
        const blob = await storage.get(id);
        return blob ? ok(URL.createObjectURL(blob)) : fileMissing("[device/files.url]");
      } catch (cause) {
        return fileError(cause, "[device/files.url]");
      }
    },
    async delete(id) {
      try {
        await storage.delete(id);
        return ok(undefined);
      } catch (cause) {
        return fileError(cause, "[device/files.delete]");
      }
    },
  };
}

/** Forgets everything on reload. For mock mode and tests, and for the browser until the database exists. */
export function createMemoryBlobStorage(): BlobStorage {
  const blobs = new Map<string, Blob>();
  return {
    get: async (id) => blobs.get(id),
    put: async (id, blob) => void blobs.set(id, blob),
    delete: async (id) => void blobs.delete(id),
  };
}
