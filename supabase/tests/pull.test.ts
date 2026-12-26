import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createFakeProject, type FakeProject } from "./fakeProject";
import { openFamily, rice, TODAY, water } from "./family";
import { dataOf, openPhone, type Phone } from "./openPhone";

let project: FakeProject;
let liza: Phone;
let marco: Phone;
beforeAll(async () => {
  project = await createFakeProject();
}, 30_000);
beforeEach(async () => {
  ({ liza, marco } = await openFamily(project));
});

const add = async (phone: Phone, note = "") => dataOf(await phone.records.expenses.save({ ...rice, note }));
const notesOf = async (phone: Phone) =>
  dataOf(await phone.records.expenses.list({}))
    .map(({ note }) => note)
    .sort();
/** One run, as the app does it. */
async function sync(phone: Phone) {
  phone.sync.start();
  await phone.sync.now();
  phone.sync.stop();
  return phone.sync.state();
}

describe("reading", () => {
  it("brings every kind of record to the other phone, and only once", async () => {
    dataOf(await liza.records.bills.save({ ...water, defaultAmountCentavos: 500_00 }, TODAY));
    await add(liza, "rice");
    dataOf(await liza.records.budgets.save({ categoryId: null, amountCentavos: 10_000_00, fromMonth: "2026-12" }));
    dataOf(await liza.records.categories.setPreference({ builtInId: "tuition", renamedTo: null, hidden: true }));
    await liza.push();
    expect(await marco.pull()).toBeGreaterThan(3);
    for (const table of ["bills", "billPeriods", "expenses", "budgets", "categoryPreferences"] as const) {
      const seen = async (phone: Phone) =>
        (await phone.db.table(table).toArray()).map((record) => ({ ...record, updatedAt: "" }));
      expect(await seen(marco), table).toEqual(await seen(liza));
    }
    expect(await marco.pull()).toBe(0);
  });

  it("gets everything in pages, also when somebody edits a record between two pages", async () => {
    const saved = [];
    for (let count = 0; count < 7; count += 1) saved.push(await add(liza, `n${count}`));
    await liza.push();
    let pages = 0;
    marco.network.lost = ({ method, url }) => {
      if (method === "GET" && url.includes("/expenses")) pages += 1;
      return null;
    };
    // The first record moves to the end, so every other one moves up by one.
    const first = saved[0]?.id;
    const edit = project.db.query.bind(project.db);
    const ask = project.fetch;
    let done = false;
    project.fetch = async (input, init) => {
      const answer = await ask(input, init);
      if (!done && pages === 1) {
        done = true;
        await edit("update public.expenses set note = 'later' where id = $1", [first]);
      }
      return answer;
    };
    await marco.pull({ pageSize: 2 });
    project.fetch = ask;
    expect(pages).toBeGreaterThan(3);
    expect(await notesOf(marco)).toEqual(["later", "n1", "n2", "n3", "n4", "n5", "n6"]);
  });

  it("goes on where it stopped when the connection is lost", async () => {
    for (let count = 0; count < 6; count += 1) await add(liza, `n${count}`);
    await liza.push();
    let pages = 0;
    marco.network.lost = ({ url }) => {
      if (!url.includes("/expenses")) return null;
      pages += 1;
      return pages === 3 ? "request" : null;
    };
    await expect(marco.pull({ pageSize: 2 })).rejects.toThrow();
    expect(await notesOf(marco)).toHaveLength(4);
    await marco.pull({ pageSize: 2 });
    expect(await notesOf(marco)).toHaveLength(6);
  });

  it("does not touch a record that waits to be sent", async () => {
    const saved = await add(liza, "first");
    await liza.push();
    await marco.pull();
    dataOf(await marco.records.expenses.save({ ...saved, note: "from Marco" }));
    dataOf(await liza.records.expenses.save({ ...saved, note: "from Liza" }));
    await liza.push();
    await marco.pull();
    expect(await notesOf(marco)).toEqual(["from Marco"]);
    // Sending it finds out, and keeps both.
    expect((await marco.push()).conflicts).toBe(1);
    expect(await notesOf(marco)).toEqual(["from Liza"]);
  });

  it("takes away what somebody else deleted", async () => {
    const saved = await add(liza);
    await liza.push();
    await marco.pull();
    dataOf(await liza.records.expenses.remove(saved.id));
    await liza.push();
    expect(await marco.pull()).toBe(1);
    expect(await notesOf(marco)).toEqual([]);
  });

  it("does not stop at a record of a newer app, and reads it again after an update", async () => {
    const [strange] = [await add(liza, "strange"), await add(liza, "good")];
    await liza.push();
    await project.db.query("alter table public.expenses drop constraint if exists expenses_method_check");
    await project.db.query("update public.expenses set method = 'crypto' where id = $1", [strange.id]);
    await add(liza, "later");
    await liza.push();
    await marco.pull();
    expect(await notesOf(marco)).toEqual(["good", "later"]);
    await project.db.query("update public.expenses set method = 'cash' where id = $1", [strange.id]);
    await marco.pull();
    expect(await notesOf(marco)).toEqual(["good", "later", "strange"]);
  });
});

describe("a whole run", () => {
  it("fills a new phone of the same person", async () => {
    await add(liza, "rice");
    await sync(liza);
    const session = (await liza.supabase.auth.getSession()).data.session;
    const tablet = openPhone(project);
    await tablet.supabase.auth.setSession(session ?? { access_token: "", refresh_token: "" });
    dataOf(await tablet.connection.check());
    expect(await sync(tablet)).toMatchObject({ error: null, finishedAt: expect.any(Date) });
    expect(await notesOf(tablet)).toEqual(["rice"]);
  });

  it("tells the screens once, and only when something is different", async () => {
    dataOf(await liza.records.bills.save(water, TODAY));
    await add(liza);
    await sync(liza);
    marco.onChanged.mockClear();
    await sync(marco);
    expect(marco.onChanged).toHaveBeenCalledTimes(1);
    await sync(marco);
    expect(marco.onChanged).toHaveBeenCalledTimes(1);
  });

  it("says that there is no connection, and goes on later", async () => {
    await add(liza, "rice");
    liza.network.connected = false;
    expect(await sync(liza)).toMatchObject({ finishedAt: null, error: { code: "offline" } });
    liza.network.connected = true;
    expect(await sync(liza)).toMatchObject({ finishedAt: expect.any(Date), error: null });
    expect(await liza.db.outbox.count()).toBe(0);
  });

  it("does nothing with a household that nobody put online", async () => {
    const phone = openPhone(project);
    dataOf(await phone.records.households.create({ name: "Cruz", displayName: "Ana" }));
    await add(phone);
    expect(await sync(phone)).toEqual({ running: false, finishedAt: null, error: null });
    dataOf(await phone.account.createAccount({ email: `ana${Date.now()}@example.com`, password: "long-enough" }));
    expect(await sync(phone)).toEqual({ running: false, finishedAt: null, error: null });
    expect(await phone.db.outbox.toArray()).toMatchObject([{ attempts: 0 }]);
  });

  it("starts reading from the beginning after another household was open", async () => {
    await add(liza, "rice");
    await sync(liza);
    await sync(marco);
    dataOf(await marco.connection.leaveRecords());
    await sync(marco);
    expect(await notesOf(marco)).toEqual(["rice"]);
  });
});
