import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createFakeProject, type FakeProject } from "./fakeProject";
import { openFamily, rice, TODAY, water } from "./family";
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

const row = async (table: string, id: string) =>
  (await project.db.query<Record<string, unknown>>(`select * from public.${table} where id = $1`, [id])).rows[0];
const waiting = (phone: Phone) => phone.db.outbox.toArray();
const addRice = async (phone: Phone) => dataOf(await phone.records.expenses.save(rice));
/** As it comes back from a pull: the same record, seen by both. */
async function share(from: Phone, to: Phone) {
  const saved = await addRice(from);
  await from.push();
  const seen = dataOf(await from.records.expenses.get(saved.id));
  await to.db.expenses.put(seen);
  return seen;
}
/** Something goes wrong once, with the first request that changes something. */
function loseOne(phone: Phone, part: "request" | "reply", methods = ["POST", "PATCH"]) {
  let done = false;
  phone.network.lost = ({ method }) => {
    if (done || !methods.includes(method)) return null;
    done = true;
    return part;
  };
}

describe("new records", () => {
  it("arrive with their parents first, and get the number of the server", async () => {
    const expense = await addRice(liza);
    const bill = dataOf(await liza.records.bills.save({ ...water, defaultAmountCentavos: 500_00 }, TODAY));
    const [period] = dataOf(await liza.records.billPeriods.listByDueDate({ billId: bill.id }));
    if (!period) throw new Error("no period");
    dataOf(
      await liza.records.payments.record({
        billPeriodId: period.id,
        amountCentavos: 500_00,
        paidOn: TODAY,
        method: "gcash",
        paidBy: null,
        reference: "123",
        note: "",
      }),
    );
    const entries = (await waiting(liza)).length;
    expect(await liza.push()).toEqual({ pushed: entries, failed: 0, conflicts: 0 });
    expect(await waiting(liza)).toEqual([]);
    expect(await row("expenses", expense.id)).toMatchObject({ rev: 1, amount_centavos: 100_00 });
    expect(await row("bills", bill.id)).toMatchObject({ frequency: "monthly", reminder_days: [3] });
    expect(dataOf(await liza.records.expenses.get(expense.id)).rev).toBe(1);
  });

  it("go together, so that a first sync does not take minutes", async () => {
    for (let count = 0; count < 30; count += 1) await addRice(liza);
    let requests = 0;
    liza.network.lost = () => {
      requests += 1;
      return null;
    };
    expect((await liza.push()).pushed).toBe(30);
    expect(requests).toBe(1);
  });

  it("are there once when the reply was lost, also after an edit", async () => {
    const saved = await addRice(liza);
    loseOne(liza, "reply");
    await expect(liza.push()).rejects.toThrow();
    dataOf(await liza.records.expenses.save({ ...saved, note: "typed meanwhile" }));
    expect(await liza.push()).toMatchObject({ pushed: 2, conflicts: 0 });
    expect(await row("expenses", saved.id)).toMatchObject({ note: "typed meanwhile", rev: 2 });
  });

  it("wait without a mark against them when there is no connection", async () => {
    await addRice(liza);
    liza.network.connected = false;
    await expect(liza.push()).rejects.toThrow();
    expect(await waiting(liza)).toMatchObject([{ failures: 0, lastError: null }]);
    liza.network.connected = true;
    expect((await liza.push()).pushed).toBe(1);
  });

  it("do not hold each other up when the server refuses one", async () => {
    const good = await addRice(liza);
    const bad = await addRice(liza);
    await liza.db.expenses.update(bad.id, { amountCentavos: 0 });
    const last = await addRice(liza);
    expect(await liza.push()).toEqual({ pushed: 2, failed: 1, conflicts: 0 });
    expect(await row("expenses", good.id)).toBeDefined();
    expect(await row("expenses", last.id)).toBeDefined();
    expect(await waiting(liza)).toMatchObject([{ entityId: bad.id, failures: 1, lastError: "errors:network.failed" }]);
  });
});

describe("edits", () => {
  it("are applied when nobody else changed the record", async () => {
    const seen = await share(liza, marco);
    dataOf(await marco.records.expenses.save({ ...seen, amountCentavos: 250_00 }));
    expect(await marco.push()).toEqual({ pushed: 1, failed: 0, conflicts: 0 });
    expect(await row("expenses", seen.id)).toMatchObject({ rev: 2, amount_centavos: 250_00 });
  });

  it("are applied once when the reply was lost", async () => {
    const seen = await share(liza, marco);
    dataOf(await marco.records.expenses.save({ ...seen, note: "x" }));
    loseOne(marco, "reply");
    await expect(marco.push()).rejects.toThrow();
    expect(await marco.push()).toEqual({ pushed: 1, failed: 0, conflicts: 0 });
    expect(await row("expenses", seen.id)).toMatchObject({ rev: 2, note: "x" });
    expect(dataOf(await marco.records.conflicts.list())).toEqual([]);
  });

  it("of two people keep both: the first one counts, the second one is shown", async () => {
    const seen = await share(liza, marco);
    dataOf(await liza.records.expenses.save({ ...seen, amountCentavos: 200_00 }));
    dataOf(await marco.records.expenses.save({ ...seen, amountCentavos: 300_00 }));
    await liza.push();
    expect(await marco.push()).toEqual({ pushed: 0, failed: 0, conflicts: 1 });
    expect(dataOf(await marco.records.expenses.get(seen.id))).toMatchObject({ amountCentavos: 200_00, rev: 2 });
    expect(dataOf(await marco.records.conflicts.list())).toMatchObject([
      { entity: "expenses", mine: { amountCentavos: 300_00 }, theirs: { amountCentavos: 200_00 } },
    ]);
    expect(await waiting(marco)).toEqual([]);
  });

  it("that are the same on both phones are not a conflict", async () => {
    const seen = await share(liza, marco);
    for (const phone of [liza, marco]) dataOf(await phone.records.expenses.save({ ...seen, note: "rice" }));
    await liza.push();
    expect(await marco.push()).toEqual({ pushed: 1, failed: 0, conflicts: 0 });
    expect(dataOf(await marco.records.expenses.get(seen.id)).rev).toBe(2);
  });

  it("of a viewer are refused with a reason, and stay on the phone", async () => {
    const seen = await share(liza, marco);
    await project.db.query("update public.household_members set role = 'viewer' where display_name = 'Marco'");
    dataOf(await marco.records.expenses.save({ ...seen, note: "x" }));
    const added = await addRice(marco);
    expect(await marco.push()).toEqual({ pushed: 0, failed: 2, conflicts: 0 });
    expect(await waiting(marco)).toMatchObject(
      [seen.id, added.id].map((entityId) => ({ entityId, lastError: "errors:account.notAllowed" })),
    );
    expect(dataOf(await marco.records.expenses.get(seen.id)).note).toBe("x");
    expect(await row("expenses", seen.id)).toMatchObject({ note: "", rev: 1 });
  });
});

describe("deleting", () => {
  it("marks the record on the server, and can be undone", async () => {
    const seen = await share(liza, marco);
    dataOf(await liza.records.expenses.remove(seen.id));
    await liza.push();
    expect((await row("expenses", seen.id))?.deleted_at).not.toBeNull();
    dataOf(await liza.records.expenses.save(seen));
    await liza.push();
    expect(await row("expenses", seen.id)).toMatchObject({ deleted_at: null, rev: 3 });
  });

  it("does not take away an edit of somebody else without a word", async () => {
    const seen = await share(liza, marco);
    dataOf(await liza.records.expenses.save({ ...seen, note: "important" }));
    dataOf(await marco.records.expenses.remove(seen.id));
    await liza.push();
    expect((await marco.push()).conflicts).toBe(1);
    expect(dataOf(await marco.records.expenses.get(seen.id)).note).toBe("important");
  });
});

describe("the same due date from two phones", () => {
  /** Both have the bill, and both make its periods by themselves. */
  async function sameBill() {
    const bill = dataOf(await liza.records.bills.save(water, TODAY));
    const periods = dataOf(await liza.records.billPeriods.listByDueDate({ billId: bill.id }));
    await marco.db.bills.put({ ...bill, rev: 1 });
    dataOf(await marco.records.bills.ensurePeriods(TODAY));
    const [id = ""] = periods.map((period) => period.id);
    expect(dataOf(await marco.records.billPeriods.get(id)).rev).toBe(0);
    return id;
  }
  const setAmount = async (phone: Phone, id: string, amountCentavos: number) =>
    dataOf(await phone.records.billPeriods.setAmount(id, { amountCentavos, usage: null }));

  it("becomes one, and nobody has to do anything", async () => {
    const id = await sameBill();
    await liza.push();
    expect(await marco.push()).toMatchObject({ failed: 0, conflicts: 0 });
    expect(await waiting(marco)).toEqual([]);
    expect(dataOf(await marco.records.billPeriods.get(id)).rev).toBe(1);
  });

  it("takes the amount of the only one who knows it", async () => {
    const id = await sameBill();
    await setAmount(marco, id, 480_00);
    await liza.push();
    expect((await marco.push()).conflicts).toBe(0);
    expect(await row("bill_periods", id)).toMatchObject({ amount_centavos: 480_00, rev: 2 });
  });

  it("takes the amount of the first when the second has none", async () => {
    const id = await sameBill();
    await setAmount(liza, id, 480_00);
    await liza.push();
    expect((await marco.push()).conflicts).toBe(0);
    expect(dataOf(await marco.records.billPeriods.get(id)).amountCentavos).toBe(480_00);
  });

  it("keeps both amounts when they are different", async () => {
    const id = await sameBill();
    await setAmount(liza, id, 480_00);
    await setAmount(marco, id, 840_00);
    await liza.push();
    expect((await marco.push()).conflicts).toBe(1);
    expect(dataOf(await marco.records.billPeriods.get(id)).amountCentavos).toBe(480_00);
    expect(dataOf(await marco.records.conflicts.list())).toMatchObject([{ mine: { amountCentavos: 840_00 } }]);
  });
});

describe("a record that two people changed", () => {
  /** Liza's version is in use, and Marco's waits on his phone. */
  async function conflict() {
    const seen = await share(liza, marco);
    dataOf(await liza.records.expenses.save({ ...seen, amountCentavos: 200_00 }));
    dataOf(await marco.records.expenses.save({ ...seen, amountCentavos: 300_00 }));
    await liza.push();
    await marco.push();
    const [found] = dataOf(await marco.records.conflicts.list());
    if (!found) throw new Error("no conflict");
    return { id: seen.id, conflictId: found.id };
  }

  it("stays as it is when the person keeps the version of the household", async () => {
    const { id, conflictId } = await conflict();
    dataOf(await marco.records.conflicts.keepTheirs(conflictId));
    expect(dataOf(await marco.records.conflicts.list())).toEqual([]);
    expect(await waiting(marco)).toEqual([]);
    expect(dataOf(await marco.records.expenses.get(id)).amountCentavos).toBe(200_00);
  });

  it("gets the other version for everybody when the person wants that", async () => {
    const { id, conflictId } = await conflict();
    dataOf(await marco.records.conflicts.useMine(conflictId));
    expect(dataOf(await marco.records.conflicts.list())).toEqual([]);
    expect(await marco.push()).toEqual({ pushed: 1, failed: 0, conflicts: 0 });
    expect(await row("expenses", id)).toMatchObject({ amount_centavos: 300_00, rev: 3 });
    expect((await marco.records.conflicts.useMine(conflictId)).ok).toBe(false);
  });

  it("is found when the other version came while the form was open", async () => {
    const opened = await share(liza, marco);
    dataOf(await liza.records.expenses.save({ ...opened, amountCentavos: 200_00 }));
    await liza.push();
    await marco.pull();
    const typed = { ...opened, note: "typed on the open form" };
    dataOf(await marco.records.expenses.save(typed, { basedOn: opened.updatedAt }));
    expect((await marco.push()).conflicts).toBe(1);
    expect(dataOf(await marco.records.expenses.get(opened.id)).amountCentavos).toBe(200_00);
    expect(dataOf(await marco.records.conflicts.list())).toMatchObject([{ mine: { note: "typed on the open form" } }]);
  });

  it("is not seen in the person's own change that was sent while the form was open", async () => {
    const opened = await addRice(liza);
    await liza.push(); // now the server gave it a number
    dataOf(await liza.records.expenses.save({ ...opened, note: "more" }, { basedOn: opened.updatedAt }));
    expect(await liza.push()).toEqual({ pushed: 1, failed: 0, conflicts: 0 });
  });
});
