import "fake-indexeddb/auto";
import { newId } from "@listbud/domain";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type ListBudDb, openDb } from "../db";
import { createLocalRepositories } from "../local/createLocalRepositories";
import type { Repositories } from "../repositories";
import { createOutbox, type Outbox, waitAfter } from "./outbox";

let db: ListBudDb;
let records: Repositories;
let outbox: Outbox;
const NOW = new Date("2026-12-25T04:00:00Z");
const later = (ms: number) => new Date(NOW.getTime() + ms);

beforeEach(async () => {
  db = openDb(`test-${newId()}`);
  records = createLocalRepositories(db);
  outbox = createOutbox(db);
  await records.households.create({ name: "Reyes", displayName: "Liza" });
});
afterEach(() => db.delete());

const expense = {
  amountCentavos: 100,
  categoryId: "groceries" as const,
  spentOn: "2026-12-25",
  merchant: "",
  method: "cash" as const,
  paidBy: null,
  note: "",
};
async function addExpense() {
  const saved = await records.expenses.save(expense);
  if (!saved.ok) throw new Error("not saved");
  return saved.data;
}
async function sendAll() {
  return outbox.startSending(await outbox.ready(NOW));
}

describe("what is sent", () => {
  it("goes in the order that the server needs, whatever was typed first", async () => {
    await addExpense();
    await records.bills.save(
      {
        name: "Water",
        provider: null,
        categoryId: "water",
        defaultAmountCentavos: null,
        recurrence: { frequency: "monthly", firstDueOn: "2026-12-28", lastDueOn: null },
        reminderDays: [],
        accountLabel: null,
        notes: "",
      },
      "2026-12-25",
    );
    const entities = (await outbox.ready(NOW)).map(({ entity }) => entity);
    expect(entities.slice(0, 2)).toEqual(["bills", "billPeriods"]);
    expect(entities.at(-1)).toBe("expenses");
  });

  it("is the newest version, once, while it waits", async () => {
    const saved = await addExpense();
    await records.expenses.save({ ...saved, note: "rice" });
    const changes = await outbox.ready(NOW);
    expect(changes).toMatchObject([{ record: { note: "rice" }, entry: { op: "insert", attempts: 0 } }]);
  });

  it("does not take in an edit that is made while it is on its way", async () => {
    const saved = await addExpense();
    const [sent] = await sendAll();
    await records.expenses.save({ ...saved, note: "typed meanwhile" });
    if (sent) await outbox.applied(sent, 1);
    // The edit stays, waits for its own turn, and knows the number of the server.
    expect(await outbox.ready(NOW)).toMatchObject([
      { entry: { op: "update" }, record: { note: "typed meanwhile", rev: 1 } },
    ]);
  });

  it("is one entry of a record at a time, the older one first", async () => {
    const saved = await addExpense();
    await sendAll(); // the reply was lost
    await records.expenses.save({ ...saved, note: "typed later" });
    expect(await db.outbox.count()).toBe(2);
    expect(await outbox.ready(NOW)).toMatchObject([{ entry: { op: "insert", attempts: 1 } }]);
  });
});

describe("a refused entry", () => {
  it("waits longer each time, and then for the person", async () => {
    await addExpense();
    expect([1, 2, 3, 8, 9, 10].map(waitAfter)).toEqual([5_000, 10_000, 20_000, 640_000, 900_000, 900_000]);
    const [change] = await sendAll();
    if (change) await outbox.refused(change, "errors:network.failed", NOW);
    expect(await outbox.ready(later(4_999))).toEqual([]);
    expect(await outbox.nextRetry()).toEqual(later(5_000));
    expect(await outbox.ready(later(5_000))).toHaveLength(1);

    await db.outbox.toCollection().modify({ failures: 10 });
    expect(await outbox.ready(later(1e9))).toEqual([]);
    expect(await outbox.nextRetry()).toBeNull();
    await outbox.retryAll();
    expect(await outbox.ready(NOW)).toHaveLength(1);
  });

  it("does not stop the others", async () => {
    await addExpense();
    const [change] = await sendAll();
    if (change) await outbox.refused(change, "errors:network.failed", NOW);
    const other = await addExpense();
    expect((await outbox.ready(NOW)).map(({ entry }) => entry.entityId)).toEqual([other.id]);
  });
});

it("tells how much is waiting", async () => {
  const listener = vi.fn();
  const stop = outbox.watch(listener);
  await vi.waitFor(() =>
    expect(listener).toHaveBeenLastCalledWith(expect.objectContaining({ records: 0, problems: [] })),
  );
  await addExpense();
  await vi.waitFor(() =>
    expect(listener).toHaveBeenLastCalledWith(expect.objectContaining({ records: 1, problems: [] })),
  );
  const [change] = await sendAll();
  if (change) await outbox.refused(change, "errors:account.notAllowed", NOW);
  await outbox.finished(NOW);
  await vi.waitFor(() =>
    expect(listener).toHaveBeenLastCalledWith({
      records: 1,
      photos: 0,
      problems: [expect.objectContaining({ entity: "expenses", record: expect.objectContaining(expense) })],
      finishedAt: NOW.toISOString(),
      removed: false,
    }),
  );
  stop();
});
