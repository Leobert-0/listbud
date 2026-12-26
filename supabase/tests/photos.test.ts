import "fake-indexeddb/auto";
import { newId, type Receipt } from "@listbud/domain";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createFakeProject, type FakeProject } from "./fakeProject";
import { openFamily, rice } from "./family";
import { dataOf, type Phone } from "./openPhone";

let project: FakeProject;
let liza: Phone;
let marco: Phone;
beforeAll(async () => {
  project = await createFakeProject();
}, 30_000);
beforeEach(async () => {
  ({ liza, marco } = await openFamily(project));
});

async function takePhoto(phone: Phone, mimeType: Receipt["mimeType"] = "image/jpeg"): Promise<Receipt> {
  const id = newId();
  phone.files.set(`${id} full`, new Blob([`large ${id}`], { type: mimeType }));
  if (mimeType === "image/jpeg") phone.files.set(`${id} small`, new Blob([`small ${id}`], { type: mimeType }));
  const facts = { kind: "purchase" as const, linkedTo: null, width: null, height: null, sizeBytes: 5 };
  return dataOf(
    await phone.records.receipts.create({ ...facts, id, mimeType, capturedAt: "2026-12-25T04:00:00.000Z" }),
  );
}
const sync = (phone: Phone) => phone.runSync();
const statusOf = async (phone: Phone, id: string) => dataOf(await phone.records.receipts.get(id)).uploadStatus;
const filesOf = async (id: string) =>
  (
    await project.db.query<{ name: string }>("select name from storage.objects where name like $1 order by name", [
      `%${id}%`,
    ])
  ).rows.map(({ name }) => name.slice(name.indexOf("/") + 1));
const textOf = async (photo: Promise<{ ok: boolean; data?: Blob }>) => (await photo).data?.text();

describe("sending", () => {
  it("puts the small and the large photo where the household and the year say", async () => {
    const { id } = await takePhoto(liza);
    const { id: pdf } = await takePhoto(liza, "application/pdf");
    await sync(liza);
    expect(await filesOf(id)).toEqual([`2026/${id}.jpg`, `2026/${id}.thumb.jpg`]);
    expect(await filesOf(pdf)).toEqual([`2026/${pdf}.pdf`]);
    expect(await statusOf(liza, id)).toBe("uploaded");
  });

  it("does not send it twice when the reply was lost", async () => {
    const { id } = await takePhoto(liza);
    let lost = 0;
    liza.network.lost = ({ url }) => (url.includes("/storage/") && ++lost === 2 ? "reply" : null);
    expect((await sync(liza)).error?.code).toBe("offline");
    expect(await statusOf(liza, id)).toBe("local");
    expect((await sync(liza)).error).toBeNull();
    expect(await filesOf(id)).toHaveLength(2);
    expect(await statusOf(liza, id)).toBe("uploaded");
  });

  it("waits for Wi-Fi when the person wants that, and the records do not wait", async () => {
    const { id } = await takePhoto(liza);
    liza.mayUpload.mockResolvedValue(false);
    await sync(liza);
    expect(await filesOf(id)).toEqual([]);
    await sync(marco);
    expect(dataOf(await marco.records.receipts.list())).toHaveLength(1);
    liza.mayUpload.mockResolvedValue(true);
    await sync(liza);
    expect(await filesOf(id)).toHaveLength(2);
  });

  it("gets through a pile of photos, a few in each run", async () => {
    for (let count = 0; count < 12; count += 1) await takePhoto(liza);
    const waiting = () => liza.db.receipts.where({ uploadStatus: "local" }).count();
    await sync(liza);
    expect(await waiting()).toBe(2);
    // The next run begins by itself.
    liza.sync.start();
    await expect.poll(waiting).toBe(0);
    liza.sync.stop();
  });

  it("does not look for ever for a photo that is not here", async () => {
    const { id } = await takePhoto(liza);
    liza.files.clear();
    await sync(liza);
    expect(await statusOf(liza, id)).toBe("uploaded");
    expect(await filesOf(id)).toEqual([]);
  });
});

describe("on another phone", () => {
  it("is fetched when it is shown", async () => {
    const receipt = await takePhoto(liza);
    await sync(liza);
    await sync(marco);
    const theirs = dataOf(await marco.records.receipts.get(receipt.id));
    expect(theirs.uploadStatus).toBe("uploaded");
    expect(await textOf(marco.fetchPhoto(theirs, "small"))).toBe(`small ${receipt.id}`);
    expect(await textOf(marco.fetchPhoto(theirs, "full"))).toBe(`large ${receipt.id}`);
  });

  it("says why there is no photo", async () => {
    const receipt = await takePhoto(liza);
    const errorOf = async () => {
      const result = await marco.fetchPhoto(receipt, "full");
      return result.ok ? null : result.error.messageKey;
    };
    expect(await errorOf()).toBe("errors:files.notSent");
    marco.network.connected = false;
    expect(await errorOf()).toBe("errors:files.needsConnection");
  });

  it("is not there for another household", async () => {
    const receipt = await takePhoto(liza);
    await sync(liza);
    const { liza: stranger } = await openFamily(project);
    expect(await stranger.fetchPhoto(receipt, "full")).toMatchObject({
      ok: false,
      error: { messageKey: "errors:files.notSent" },
    });
  });

  it("can be linked while its photo is on its way, without a conflict", async () => {
    const { id } = await takePhoto(liza);
    liza.mayUpload.mockResolvedValue(false);
    await sync(liza);
    await sync(marco);
    const expense = dataOf(await marco.records.expenses.save(rice));
    dataOf(await marco.records.receipts.link(id, { entity: "expense", id: expense.id }));
    await sync(marco);
    // Taking over the link must not make this phone forget that it still has the photo to send.
    await sync(liza);
    expect(dataOf(await liza.records.receipts.get(id))).toMatchObject({
      linkedTo: { id: expense.id },
      uploadStatus: "local",
    });
    liza.mayUpload.mockResolvedValue(true);
    await sync(liza);
    expect(await filesOf(id)).toHaveLength(2);
    for (const phone of [liza, marco]) expect(dataOf(await phone.records.conflicts.list())).toEqual([]);
  });
});
