import "fake-indexeddb/auto";
import { type BillInput, type ExpenseInput, newId } from "@listbud/domain";
import Dexie from "dexie";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type ListBudDb, openDb } from "../db";
import type { Repositories } from "../repositories";
import { CONTRACT_TODAY, describeRepositories } from "../repositoryContract";
import { createBlobStorage } from "./blobStorage";
import { createLocalRepositories } from "./createLocalRepositories";
import { loadSampleHousehold } from "./loadSampleHousehold";

const opened: ListBudDb[] = [];
/** Every test has a database of its own. */
function openTestDb(name = newId()): ListBudDb {
  const db = openDb(name);
  opened.push(db);
  return db;
}
afterEach(async () => {
  for (const db of opened.splice(0)) await db.delete();
});

describeRepositories("local", async () => {
  const db = openTestDb();
  await loadSampleHousehold(db, { seed: 1, today: CONTRACT_TODAY });
  return createLocalRepositories(db);
});

const expense: ExpenseInput = {
  amountCentavos: 120_00,
  categoryId: "groceries",
  spentOn: CONTRACT_TODAY,
  merchant: "Test Store",
  method: "cash",
  paidBy: null,
  note: "",
};
const bill: BillInput = {
  name: "Test dues",
  provider: null,
  categoryId: "rent",
  defaultAmountCentavos: null,
  recurrence: { frequency: "monthly", firstDueOn: "2026-12-31", lastDueOn: null },
  reminderDays: [],
  accountLabel: null,
  notes: "",
};

describe("the local database", () => {
  let db: ListBudDb;
  let repositories: Repositories;
  beforeEach(async () => {
    db = openTestDb();
    repositories = createLocalRepositories(db);
  });
  const start = async (name = "Test household") => {
    const created = await repositories.households.create({ name, displayName: "Ana" });
    if (!created.ok) throw new Error(created.error.code);
    return created.data;
  };
  const saveExpense = async (input: ExpenseInput = expense) => {
    const saved = await repositories.expenses.save(input);
    if (!saved.ok) throw new Error(saved.error.code);
    return saved.data;
  };
  const outbox = async () => (await db.outbox.toArray()).map(({ entity, entityId, op }) => ({ entity, entityId, op }));

  it("is empty at first, and refuses records without a household", async () => {
    expect(await repositories.households.current()).toEqual({ ok: true, data: null });
    expect(await repositories.members.list()).toEqual({ ok: true, data: [] });
    expect(await repositories.expenses.list()).toEqual({ ok: true, data: [] });
    expect(await repositories.expenses.save(expense)).toMatchObject({ ok: false, error: { code: "not-found" } });
    expect(await db.outbox.count()).toBe(0);
  });

  it("still has everything after the app was closed", async () => {
    const household = await start();
    const saved = await saveExpense();
    db.close();
    const again = createLocalRepositories(openTestDb(db.name));
    expect(await again.households.current()).toEqual({ ok: true, data: household });
    expect(await again.expenses.list()).toEqual({ ok: true, data: [saved] });
  });

  it("keeps the records of two households apart", async () => {
    await start("First");
    const first = await saveExpense();
    await start("Second");
    expect(await repositories.expenses.get(first.id)).toMatchObject({ ok: false, error: { code: "not-found" } });
    expect(await repositories.expenses.remove(first.id)).toMatchObject({ ok: false });
    expect((await db.expenses.get(first.id))?.deletedAt).toBeNull();
  });

  it("keeps the revision that the server gave when a record is edited", async () => {
    await start();
    const saved = await saveExpense();
    await db.expenses.update(saved.id, { rev: 4 });
    expect(await saveExpense({ ...saved, note: "Edited" })).toMatchObject({ rev: 4, note: "Edited" });
  });

  describe("the outbox", () => {
    it("has one entry for a record, however often it changes, also after a removal and its undo", async () => {
      await start();
      const saved = await saveExpense();
      await saveExpense({ ...saved, note: "Edited" });
      await repositories.expenses.remove(saved.id);
      await saveExpense(saved);
      expect(await outbox()).toEqual([{ entity: "expenses", entityId: saved.id, op: "insert" }]);
      expect(await repositories.expenses.get(saved.id)).toMatchObject({ ok: true });
    });

    it("gets a second entry when the first may have reached the server", async () => {
      await start();
      const saved = await saveExpense();
      await db.outbox.toCollection().modify({ attempts: 1 });
      await repositories.expenses.remove(saved.id);
      expect(await outbox()).toEqual([
        { entity: "expenses", entityId: saved.id, op: "insert" },
        { entity: "expenses", entityId: saved.id, op: "update" },
      ]);
    });

    it("hears about every synced kind of record", async () => {
      const { id: householdId } = await start();
      await repositories.bills.save(bill, CONTRACT_TODAY);
      const [period] = await db.billPeriods.toArray();
      if (!period) throw new Error("No period");
      await repositories.payments.record({
        billPeriodId: period.id,
        amountCentavos: 100,
        paidOn: CONTRACT_TODAY,
        method: "cash",
        paidBy: null,
        reference: null,
        note: "",
      });
      await repositories.categories.setPreference({ builtInId: "water", hidden: true, renamedTo: null });
      await repositories.categories.saveCustom({ name: "Pets", kind: "expense", icon: "package", hidden: false });
      await repositories.budgets.save({ categoryId: null, fromMonth: "2026-12", amountCentavos: 100_00 });
      const entities = (await outbox()).map(({ entity }) => entity);
      expect(new Set(entities)).toEqual(
        new Set(["bills", "billPeriods", "payments", "categoryPreferences", "customCategories", "budgets"]),
      );
      expect((await outbox()).find(({ entity }) => entity === "categoryPreferences")?.entityId).toBe(
        `${householdId}_water`,
      );
    });
  });

  describe("when something goes wrong", () => {
    it("writes neither the record nor its entry when the outbox fails", async () => {
      await start();
      vi.spyOn(db.outbox, "add").mockImplementation(() => Dexie.Promise.reject(new Error("no")));
      expect(await repositories.expenses.save(expense)).toMatchObject({ ok: false, error: { code: "unknown" } });
      expect(await db.expenses.count()).toBe(0);
    });

    it("takes the payment back when the amount of its period cannot be saved", async () => {
      await start();
      await repositories.bills.save(bill, CONTRACT_TODAY);
      const [period] = await db.billPeriods.toArray();
      if (!period) throw new Error("No period");
      vi.spyOn(db.billPeriods, "put").mockImplementation(() => Dexie.Promise.reject(new Error("no")));
      const payment = { paidOn: CONTRACT_TODAY, method: "cash", paidBy: null, reference: null, note: "" } as const;
      const recorded = await repositories.payments.record({ ...payment, billPeriodId: period.id, amountCentavos: 100 });
      expect(recorded.ok).toBe(false);
      expect(await db.payments.count()).toBe(0);
    });

    it.each([
      Object.assign(new Error("aborted"), { name: "AbortError", inner: { name: "QuotaExceededError" } }),
      Object.assign(new Error("IO error: 000056.log: FILE_ERROR_NO_SPACE"), { name: "UnknownError" }),
    ])("says that the phone is full, also when it hides that in another error (%s)", async (full) => {
      await start();
      vi.spyOn(db.expenses, "put").mockImplementation(() => Dexie.Promise.reject(full));
      expect(await repositories.expenses.save(expense)).toMatchObject({
        ok: false,
        error: { code: "storage-full", messageKey: "errors:files.storageFull" },
      });
    });
  });

  it("works again after the phone was full, without a restart", async () => {
    await start();
    db.close({ disableAutoOpen: false });
    const full = Object.assign(new Error("Encountered full disk"), { name: "QuotaExceededError" });
    const open = vi.spyOn(indexedDB, "open").mockImplementation(() => {
      throw full;
    });
    expect(await repositories.expenses.save(expense)).toMatchObject({ ok: false, error: { code: "storage-full" } });
    open.mockRestore();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect((await repositories.expenses.save(expense)).ok).toBe(true);
    expect(await db.expenses.count()).toBe(1);
  });

  it("saves no bill when its periods cannot be made", async () => {
    await start();
    vi.spyOn(db.billPeriods, "put").mockImplementation(() => Dexie.Promise.reject(new Error("no")));
    expect((await repositories.bills.save(bill, CONTRACT_TODAY)).ok).toBe(false);
    expect(await db.bills.count()).toBe(0);
  });

  it("does not bring back a period that was deleted", async () => {
    await start();
    await repositories.bills.save(bill, CONTRACT_TODAY);
    await db.billPeriods.toCollection().modify({ deletedAt: "2026-12-25T01:00:00.000Z" });
    await repositories.bills.ensurePeriods("2026-12-25");
    expect(await repositories.billPeriods.listByDueDate()).toEqual({ ok: true, data: [] });
  });

  it("keeps receipt images for a browser", async () => {
    const files = createBlobStorage(db);
    await files.put("r1", new Blob(["image"], { type: "image/jpeg" }));
    expect((await files.get("r1"))?.size).toBe(5);
    await files.delete("r1");
    expect(await files.get("r1")).toBeUndefined();
  });
});
