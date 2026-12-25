import type { ListBudDb } from "../db";

/**
 * Which receipts are being saved. Files are deleted by this list only, and never because the database does not know
 * them: Android can clear the database and keep the files, and then every photo of the family would look left over.
 */
const PREFIX = "savingReceipt:";

export const noteAnnounced = (db: ListBudDb, id: string, now: Date) =>
  db.syncState.put({ key: PREFIX + id, value: now.toISOString() });
export const forgetAnnounced = (db: ListBudDb, id: string) => db.syncState.delete(PREFIX + id);

export async function findLeftOver(db: ListBudDb, before: Date): Promise<string[]> {
  const announced = await db.syncState.where("key").startsWith(PREFIX).toArray();
  const old = announced.filter(({ value }) => value < before.toISOString()).map(({ key }) => key.slice(PREFIX.length));
  // create() forgets it in the same transaction, so this finds none. A photo is worth a second look.
  const known = await db.receipts.bulkGet(old);
  return old.filter((_, index) => known[index] === undefined);
}
