import "fake-indexeddb/auto";
import type { SyncProgress } from "@listbud/data";
import { beforeAll, describe, expect, it } from "vitest";
import { createFakeProject, type FakeProject } from "./fakeProject";
import { openFamily, rice } from "./family";
import { dataOf, openPhone, type Phone } from "./openPhone";

let project: FakeProject;
let liza: Phone;
let marco: Phone;
beforeAll(async () => {
  project = await createFakeProject();
}, 30_000);

const open = async () => {
  ({ liza, marco } = await openFamily(project));
  await marco.runSync();
  await liza.runSync();
};
const membersOf = async (phone: Phone) => dataOf(await phone.records.members.list());
const idOf = async (phone: Phone, name: string) =>
  (await membersOf(phone)).find(({ displayName }) => displayName === name)?.userId ?? "";
const roles = async (phone: Phone) =>
  Object.fromEntries((await membersOf(phone)).map(({ displayName, role }) => [displayName, role]));
const progressOf = (phone: Phone) =>
  new Promise<SyncProgress>((resolve) => {
    const stop = phone.progress.watch((progress) => {
      resolve(progress);
      setTimeout(() => stop());
    });
  });
/** The app keeps syncing while it is open. A test starts it, so that `now` works. */
const whileOpen = async <T>(phone: Phone, work: () => Promise<T>) => {
  phone.sync.start();
  try {
    return await work();
  } finally {
    phone.sync.stop();
  }
};
const everything = async (phone: Phone) => {
  const tables = phone.db.tables.filter(({ name }) => name !== "syncState");
  return (await Promise.all(tables.map((table) => table.count()))).reduce((sum, count) => sum + count, 0);
};

describe("sharing a household", () => {
  it("lets a person in with a code that works once", async () => {
    await open();
    const code = dataOf(await liza.members.invite());
    const nena = openPhone(project);
    dataOf(await nena.account.createAccount({ email: "nena@example.com", password: "long-enough" }));
    dataOf(await nena.connection.join({ code, displayName: "Nena" }));
    expect(await roles(nena)).toEqual({ Liza: "owner", Marco: "member", Nena: "member" });
    const late = openPhone(project);
    dataOf(await late.account.createAccount({ email: "late@example.com", password: "long-enough" }));
    expect((await late.connection.join({ code, displayName: "Late" })).ok).toBe(false);
  });

  it("lets only an owner invite, change roles and remove", async () => {
    await open();
    const lizaId = await idOf(marco, "Liza");
    for (const refused of [
      await marco.members.invite(),
      await marco.members.setRole(lizaId, "viewer"),
      await marco.members.remove(lizaId),
    ]) {
      expect(!refused.ok && refused.error.messageKey).toBe("errors:account.notAllowed");
    }
    expect(await roles(liza)).toEqual({ Liza: "owner", Marco: "member" });
  });

  it("shows a new role on both phones", async () => {
    await open();
    const marcoId = await idOf(liza, "Marco");
    dataOf(await whileOpen(liza, () => liza.members.setRole(marcoId, "viewer")));
    expect(await roles(liza)).toEqual({ Liza: "owner", Marco: "viewer" });
    await marco.runSync();
    expect(await roles(marco)).toEqual({ Liza: "owner", Marco: "viewer" });
  });
});

describe("a person who was removed", () => {
  it("is told, and then nothing of the household is left on the phone", async () => {
    await open();
    dataOf(await marco.records.expenses.save(rice));
    await marco.runSync();
    const marcoId = await idOf(liza, "Marco");
    dataOf(await whileOpen(liza, () => liza.members.remove(marcoId)));
    expect(await roles(liza)).toEqual({ Liza: "owner" });

    expect((await progressOf(marco)).removed).toBe(false);
    await marco.runSync();
    expect((await progressOf(marco)).removed).toBe(true);
    // Not before the person has read it.
    expect(dataOf(await marco.records.expenses.list())).toHaveLength(1);

    expect(dataOf(await marco.members.acceptRemoval())).toEqual({ kind: "empty" });
    expect(await everything(marco)).toBe(0);
    expect((await progressOf(marco)).removed).toBe(false);
    // What they added stays with the household.
    await liza.runSync();
    expect(dataOf(await liza.records.expenses.list())).toHaveLength(1);
  });

  it("can clear the phone without a connection", async () => {
    await open();
    const marcoId = await idOf(liza, "Marco");
    dataOf(await liza.members.remove(marcoId));
    await marco.runSync();
    marco.network.connected = false;
    expect(dataOf(await marco.members.acceptRemoval())).toEqual({ kind: "empty" });
    expect(await everything(marco)).toBe(0);
  });

  it("keeps everything when they were invited again before they read it", async () => {
    await open();
    dataOf(await liza.members.remove(await idOf(liza, "Marco")));
    await marco.runSync();
    const code = dataOf(await liza.members.invite());
    dataOf(await marco.connection.join({ code, displayName: "Marco" }));
    expect((await progressOf(marco)).removed).toBe(false);
  });

  it("is not mixed up with a bad connection, or with another account on the same phone", async () => {
    await open();
    marco.network.connected = false;
    await marco.runSync();
    expect((await progressOf(marco)).removed).toBe(false);
    marco.network.connected = true;
    dataOf(await marco.account.signOut());
    await marco.runSync();
    expect((await progressOf(marco)).removed).toBe(false);
    dataOf(await marco.account.createAccount({ email: `guest${Math.random()}@example.com`, password: "long-enough" }));
    await marco.runSync();
    expect((await progressOf(marco)).removed).toBe(false);
  });
});

describe("leaving", () => {
  it("first sends what waits, and then clears the phone", async () => {
    await open();
    dataOf(await marco.records.expenses.save(rice));
    expect(dataOf(await whileOpen(marco, () => marco.members.leave()))).toEqual({ kind: "empty" });
    expect(await everything(marco)).toBe(0);
    await liza.runSync();
    expect(await roles(liza)).toEqual({ Liza: "owner" });
    expect(dataOf(await liza.records.expenses.list())).toHaveLength(1);
  });

  it("does not happen without a connection, or for the only owner", async () => {
    await open();
    dataOf(await liza.records.expenses.save(rice));
    liza.network.connected = false;
    expect((await whileOpen(liza, () => liza.members.leave())).ok).toBe(false);
    liza.network.connected = true;
    const refused = await whileOpen(liza, () => liza.members.leave());
    expect(!refused.ok && refused.error.messageKey).toBe("errors:household.needsOwner");
    expect(dataOf(await liza.records.expenses.list())).toHaveLength(1);
  });
});
