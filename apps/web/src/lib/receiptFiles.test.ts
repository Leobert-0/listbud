import "fake-indexeddb/auto";
import { createBlobStorage, createLocalRepositories, type ListBudDb, loadSampleHousehold, openDb } from "@listbud/data";
import { createBlobFileStore, type FileStore } from "@listbud/device";
import { err, newId } from "@listbud/domain";
import type { PreparedReceipt } from "@listbud/receipts";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { deleteLeftOverFiles, saveReceipt } from "./receiptFiles";

const jpeg = (text: string) => new Blob([text], { type: "image/jpeg" });
const prepared: PreparedReceipt = {
  mimeType: "image/jpeg",
  file: jpeg("photo"),
  thumbnail: jpeg("small"),
  width: 1500,
  height: 2000,
};
const details = () => ({ id: newId(), kind: "purchase", capturedAt: "2026-12-25T04:00:00.000Z" }) as const;
const inHours = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000);

let db: ListBudDb;
let stores: { files: FileStore; receipts: ReturnType<typeof createLocalRepositories>["receipts"] };
beforeEach(async () => {
  db = openDb(`test-${newId()}`);
  await loadSampleHousehold(db, { seed: 1, today: "2026-12-25" });
  stores = { files: createBlobFileStore(createBlobStorage(db)), receipts: createLocalRepositories(db).receipts };
});
afterEach(() => db.delete());
const keptFiles = async () => (await db.files.toCollection().primaryKeys()).sort();

it("keeps both images and then the record, and the clean-up leaves them alone", async () => {
  const wanted = details();
  const saved = await saveReceipt(stores, prepared, wanted);
  expect(saved.ok && saved.data).toMatchObject({ id: wanted.id, sizeBytes: 5, width: 1500, uploadStatus: "local" });
  await deleteLeftOverFiles(stores, inHours(48));
  expect(await keptFiles()).toEqual([wanted.id, `${wanted.id}.thumb`]);
});

it("deletes the files of a save that was cut off, but not while it may still be running", async () => {
  const wanted = details();
  const create = vi.spyOn(stores.receipts, "create").mockResolvedValue(
    err({
      code: "unknown",
      messageKey: "errors:database.failed",
      context: "test",
    }),
  );
  expect((await saveReceipt(stores, prepared, wanted)).ok).toBe(false);
  await deleteLeftOverFiles(stores, inHours(0));
  expect(await keptFiles()).toHaveLength(2);

  // Trying again with the same photo works, and then nothing is left over.
  create.mockRestore();
  const again = details();
  expect((await saveReceipt(stores, prepared, wanted)).ok).toBe(true);
  await stores.receipts.announce(again.id, inHours(0));
  await stores.files.put(again.id, prepared.file);
  await deleteLeftOverFiles(stores, inHours(2));
  expect(await keptFiles()).toEqual([wanted.id, `${wanted.id}.thumb`]);
  expect(await stores.receipts.leftOver(inHours(2))).toMatchObject({ data: [] });
});

it("never deletes the photos when the database was cleared and the files were not", async () => {
  await saveReceipt(stores, prepared, details());
  const photos = await keptFiles();
  await Promise.all(db.tables.filter((table) => table.name !== "files").map((table) => table.clear()));
  await deleteLeftOverFiles(stores, inHours(1000));
  expect(await keptFiles()).toEqual(photos);
});

it("tries again at the next start when a file could not be deleted", async () => {
  const wanted = details();
  await stores.receipts.announce(wanted.id, inHours(-2));
  await stores.files.put(wanted.id, prepared.file);
  const broken = async () => err({ code: "unknown", messageKey: "errors:files.failed", context: "test" });
  await deleteLeftOverFiles({ ...stores, files: { ...stores.files, delete: broken } }, inHours(0));
  expect(await stores.receipts.leftOver(inHours(0))).toMatchObject({ data: [wanted.id] });
  await deleteLeftOverFiles(stores, inHours(0));
  expect(await keptFiles()).toEqual([]);
});
