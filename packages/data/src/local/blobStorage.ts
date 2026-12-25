import type { ListBudDb } from "../db";

/** Receipt images in a browser. It fits BlobStorage of @listbud/device, which may not import this package. */
export function createBlobStorage(db: ListBudDb) {
  return {
    get: async (id: string): Promise<Blob | undefined> => (await db.files.get(id))?.blob,
    async put(id: string, blob: Blob): Promise<void> {
      await db.files.put({ id, blob });
    },
    delete: async (id: string): Promise<void> => db.files.delete(id),
  };
}
