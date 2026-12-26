import {
  addDays,
  type Backup,
  type BillInput,
  type ExpenseInput,
  newId,
  type PaymentInput,
  parseBackup,
  type ReceiptInput,
  type Result,
  sumCentavos,
} from "@listbud/domain";
import { ledgerEntries } from "@listbud/ledger";
import { beforeEach, describe, expect, it } from "vitest";
import type { Repositories } from "./repositories";

export const CONTRACT_TODAY = "2026-12-25";

const expense: ExpenseInput = {
  amountCentavos: 1284_50,
  categoryId: "groceries",
  spentOn: CONTRACT_TODAY,
  merchant: "Contract Store",
  method: "cash",
  paidBy: null,
  note: "",
};
const payment = (billPeriodId: string, amountCentavos: number): PaymentInput => ({
  billPeriodId,
  amountCentavos,
  paidOn: CONTRACT_TODAY,
  method: "gcash",
  paidBy: null,
  reference: null,
  note: "",
});
const receipt = (): ReceiptInput => ({
  id: newId(),
  kind: "purchase",
  linkedTo: null,
  mimeType: "image/jpeg",
  width: 900,
  height: 1200,
  sizeBytes: 1000,
  capturedAt: "2026-12-25T01:00:00.000Z",
});

async function data<T>(result: Promise<Result<T>>): Promise<T> {
  const settled = await result;
  if (!settled.ok) throw new Error(`${settled.error.code} ${settled.error.context}`);
  return settled.data;
}
async function error<T>(result: Promise<Result<T>>) {
  const settled = await result;
  return settled.ok ? null : { code: settled.error.code, messageKey: settled.error.messageKey };
}

/** What every set of repositories must do. `create` starts with the sample household at CONTRACT_TODAY. */
export function describeRepositories(name: string, create: () => Promise<Repositories>): void {
  describe(`${name} repositories`, () => {
    let repositories: Repositories;
    beforeEach(async () => {
      repositories = await create();
    });
    const billNamed = async (billName: string) => {
      const bill = (await data(repositories.bills.list())).find((candidate) => candidate.name === billName);
      if (!bill) throw new Error("The sample bill is missing");
      return bill;
    };
    const currentPeriod = async (billName: string) => {
      const { id: billId } = await billNamed(billName);
      const periods = await data(repositories.billPeriods.listByDueDate({ billId, to: addDays(CONTRACT_TODAY, 14) }));
      const period = periods.at(-1);
      if (!period) throw new Error("The sample period is missing");
      return period;
    };

    describe("expenses", () => {
      it("adds, edits and removes one", async () => {
        const added = await data(repositories.expenses.save(expense));
        expect(added).toMatchObject({ ...expense, rev: 0, deletedAt: null });
        await data(repositories.expenses.save({ ...added, note: "Edited" }));
        expect(await data(repositories.expenses.get(added.id))).toMatchObject({ id: added.id, note: "Edited" });

        await data(repositories.expenses.remove(added.id));
        expect(await error(repositories.expenses.get(added.id))).toMatchObject({ code: "not-found" });
        expect(await data(repositories.expenses.list({ search: "contract store" }))).toEqual([]);
      });

      it("refuses a wrong one with the message for the form, and saves nothing", async () => {
        const before = await data(repositories.expenses.list());
        expect(await error(repositories.expenses.save({ ...expense, amountCentavos: 0 }))).toEqual({
          code: "invalid-data",
          messageKey: "errors:amount.aboveZero",
        });
        expect(await data(repositories.expenses.list())).toEqual(before);
      });

      it("filters by date, category and words, newest first", async () => {
        const filter = { from: "2026-12-01", to: "2026-12-20", categoryId: "transport" };
        const found = await data(repositories.expenses.list(filter));
        expect(found.length).toBeGreaterThan(1);
        for (const { spentOn, categoryId } of found) {
          expect(spentOn >= filter.from && spentOn <= filter.to && categoryId === "transport").toBe(true);
        }
        const dates = found.map(({ spentOn }) => spentOn);
        expect(dates).toEqual([...dates].sort().reverse());

        const added = await data(repositories.expenses.save(expense));
        expect(await data(repositories.expenses.list({ search: " CONTRACT " }))).toEqual([added]);
      });
    });

    describe("bills", () => {
      const condoDues: BillInput = {
        name: "Condo dues",
        provider: null,
        categoryId: "rent",
        defaultAmountCentavos: 1500_00,
        recurrence: { frequency: "monthly", firstDueOn: "2026-12-31", lastDueOn: null },
        reminderDays: [1],
        accountLabel: null,
        notes: "",
      };
      const periodsOf = async (billId: string) =>
        (await data(repositories.billPeriods.listByDueDate({ billId }))).map(({ id, amountCentavos }) => [
          id.slice(-"2026-12-31".length),
          amountCentavos,
        ]);

      it("creates the periods of a new bill 60 days ahead, once", async () => {
        const bill = await data(repositories.bills.save(condoDues, CONTRACT_TODAY));
        expect(await periodsOf(bill.id)).toEqual([
          ["2026-12-31", 1500_00],
          ["2027-01-31", 1500_00],
        ]);
        // The sample bills are not planned that far ahead yet.
        await data(repositories.bills.ensurePeriods(CONTRACT_TODAY));
        const all = await data(repositories.billPeriods.listByDueDate());
        expect(await data(repositories.bills.ensurePeriods(CONTRACT_TODAY))).toBe(0);
        expect(await data(repositories.billPeriods.listByDueDate())).toEqual(all);
      });

      it("creates the next periods as time passes", async () => {
        const bill = await data(repositories.bills.save(condoDues, CONTRACT_TODAY));
        expect(await data(repositories.bills.ensurePeriods("2026-12-30"))).toBeGreaterThan(0);
        expect(await periodsOf(bill.id)).toEqual([
          ["2026-12-31", 1500_00],
          ["2027-01-31", 1500_00],
          ["2027-02-28", 1500_00],
        ]);
      });

      it("moves unpaid periods when a bill is edited, keeps a part-paid one, and can go back", async () => {
        const bill = await data(repositories.bills.save(condoDues, CONTRACT_TODAY));
        await data(repositories.payments.record(payment(`${bill.id}_2026-12-31`, 500_00)));
        await data(
          repositories.billPeriods.setAmount(`${bill.id}_2027-01-31`, { amountCentavos: 1612_35, usage: null }),
        );
        const original = await periodsOf(bill.id);

        const recurrence = { ...bill.recurrence, firstDueOn: "2026-12-28" };
        await data(repositories.bills.save({ ...bill, recurrence, defaultAmountCentavos: 1600_00 }, CONTRACT_TODAY));
        expect(await periodsOf(bill.id)).toEqual([
          ["2026-12-28", 1600_00],
          ["2026-12-31", 1500_00],
          ["2027-01-28", 1600_00],
        ]);

        await data(repositories.bills.save(bill, CONTRACT_TODAY));
        expect(await periodsOf(bill.id)).toEqual(original);
      });

      it("changes no period when only the name is new", async () => {
        const bill = await data(repositories.bills.save(condoDues, CONTRACT_TODAY));
        const before = await data(repositories.billPeriods.listByDueDate({ billId: bill.id }));
        await data(repositories.bills.save({ ...bill, name: "Village dues" }, CONTRACT_TODAY));
        expect(await data(repositories.billPeriods.listByDueDate({ billId: bill.id }))).toEqual(before);
      });

      it("creates no more periods after a bill has ended, and keeps its history", async () => {
        const { id: billId } = await billNamed("Internet");
        const before = await data(repositories.billPeriods.listByDueDate({ billId }));
        await data(repositories.bills.end(billId, CONTRACT_TODAY));
        await data(repositories.bills.ensurePeriods(CONTRACT_TODAY));
        expect(await data(repositories.billPeriods.listByDueDate({ billId }))).toEqual(before);
      });
    });

    describe("payments", () => {
      it("sets an amount that was not known yet", async () => {
        const water = await currentPeriod("Water");
        expect(water.amountCentavos).toBeNull();
        await data(repositories.payments.record(payment(water.id, 498_10)));
        expect((await data(repositories.billPeriods.get(water.id))).amountCentavos).toBe(498_10);
      });

      it("keeps the bill's amount when only a part is paid", async () => {
        const electricity = await currentPeriod("Electricity");
        const part = await data(repositories.payments.record(payment(electricity.id, 1000_00)));
        expect(await data(repositories.billPeriods.get(electricity.id))).toEqual(electricity);
        expect(await data(repositories.payments.listByPeriod(electricity.id))).toEqual([part]);
        await data(repositories.payments.remove(part.id));
        expect(await data(repositories.payments.listByPeriod(electricity.id))).toEqual([]);
      });

      it("refuses a payment for a period that does not exist, and one of zero", async () => {
        expect(await error(repositories.payments.record(payment("missing", 100)))).toMatchObject({ code: "not-found" });
        const water = await currentPeriod("Water");
        expect(await error(repositories.payments.record(payment(water.id, 0)))).toMatchObject({ code: "invalid-data" });
        expect((await data(repositories.billPeriods.get(water.id))).amountCentavos).toBeNull();
      });
    });

    describe("receipts", () => {
      it("finds the ones that nobody has linked, and links one", async () => {
        const [loose, ...others] = await data(repositories.receipts.list({ linkedTo: null }));
        if (!loose) throw new Error("The sample receipt is missing");
        expect(others).toEqual([]);
        const { id } = await data(repositories.expenses.save(expense));
        const linkedTo = { entity: "expense", id } as const;
        const linked = await data(repositories.receipts.link(loose.id, linkedTo));
        expect(linked).toMatchObject({ linkedTo, kind: "purchase" });
        expect((await data(repositories.receipts.list({ linkedTo }))).map((row) => row.id)).toEqual([loose.id]);
        expect(await data(repositories.receipts.list({ linkedTo: null }))).toEqual([]);
      });

      it("knows which one was never finished, and nothing else", async () => {
        const at = (time: string) => new Date(`2026-12-25T${time}:00Z`);
        const [finished, stopped, running] = [receipt(), receipt(), receipt()];
        for (const { id } of [finished, stopped]) await data(repositories.receipts.announce(id, at("08:00")));
        await data(repositories.receipts.announce(running.id, at("09:30")));
        await data(repositories.receipts.create(finished));
        expect(await data(repositories.receipts.leftOver(at("09:00")))).toEqual([stopped.id]);
        await data(repositories.receipts.forget(stopped.id));
        expect(await data(repositories.receipts.leftOver(at("09:00")))).toEqual([]);
      });

      it("comes back after a delete with its record, unless the record is full by then", async () => {
        const { id } = await data(repositories.expenses.save(expense));
        const linkedTo = { entity: "expense", id } as const;
        const kept = await data(repositories.receipts.create({ ...receipt(), linkedTo }));
        await data(repositories.receipts.remove(kept.id));
        expect(await error(repositories.receipts.get(kept.id))).toMatchObject({ code: "not-found" });
        await data(repositories.receipts.restore(kept));
        expect(await data(repositories.receipts.get(kept.id))).toMatchObject({ id: kept.id, linkedTo });

        await data(repositories.receipts.remove(kept.id));
        for (let count = 1; count <= 5; count += 1) {
          await data(repositories.receipts.create({ ...receipt(), linkedTo }));
        }
        expect(await error(repositories.receipts.restore(kept))).toMatchObject({
          messageKey: "errors:receipts.tooMany",
        });
      });

      it("takes five for one record and refuses the sixth", async () => {
        const { id } = await data(repositories.expenses.save(expense));
        const linkedTo = { entity: "expense", id } as const;
        for (let count = 1; count <= 5; count += 1) {
          await data(repositories.receipts.create({ ...receipt(), linkedTo }));
        }
        expect(await error(repositories.receipts.create({ ...receipt(), linkedTo }))).toMatchObject({
          messageKey: "errors:receipts.tooMany",
        });
        const loose = await data(repositories.receipts.create(receipt()));
        expect(await error(repositories.receipts.link(loose.id, linkedTo))).toMatchObject({ code: "invalid-data" });
      });
    });

    describe("categories", () => {
      it("merges built-in, changed and custom categories", async () => {
        await data(repositories.categories.setPreference({ builtInId: "water", hidden: true, renamedTo: null }));
        await data(repositories.categories.setPreference({ builtInId: "other", hidden: false, renamedTo: "Misc" }));
        const pets = { name: "Pets", kind: "expense", icon: "package", hidden: false } as const;
        const { id } = await data(repositories.categories.saveCustom(pets));
        const list = await data(repositories.categories.list());
        expect(list).toHaveLength(17);
        expect(list.find((category) => category.id === "water")).toMatchObject({
          hidden: true,
          nameKey: "categories:water.name",
        });
        expect(list.find((category) => category.id === "other")).toMatchObject({ nameKey: null, customName: "Misc" });
        expect(list.at(-1)).toMatchObject({ id, customName: "Pets" });
        expect(await data(repositories.expenses.save({ ...expense, categoryId: id }))).toMatchObject({
          categoryId: id,
        });
      });
    });

    describe("records on this device only", () => {
      it("replaces all reminders at once, soonest first", async () => {
        const reminder = (daysBefore: number, fireAt: string) => ({
          billPeriodId: "b1_2026-12-28",
          daysBefore,
          fireAt,
        });
        const later = reminder(0, "2026-12-28T01:00:00.000Z");
        const sooner = reminder(1, "2026-12-27T01:00:00.000Z");
        await data(repositories.reminders.replaceAll([later, sooner]));
        const first = await data(repositories.reminders.list());
        expect(first).toMatchObject([sooner, later]);
        // A number that is used again would take the older notification off the screen of the phone.
        const [again] = await data(repositories.reminders.replaceAll([sooner]));
        expect(again?.id).toBeGreaterThan(Math.max(...first.map(({ id }) => id)));
        await data(repositories.reminders.replaceAll([]));
        expect(await data(repositories.reminders.list())).toEqual([]);
      });
    });

    describe("a backup", () => {
      const total = async () => {
        const [bills, payments, expenses] = await Promise.all([
          data(repositories.bills.list()),
          data(repositories.payments.list()),
          data(repositories.expenses.list()),
        ]);
        const entries = ledgerEntries({ bills, payments, expenses, from: "0001-01-01", to: "9999-12-31" });
        return { count: entries.length, amount: sumCentavos(entries.map(({ amount }) => amount)) };
      };
      /** As it is after it was in a file. */
      const throughFile = async (made: Promise<Result<Backup>>) => {
        const backup = parseBackup(JSON.stringify(await data(made)));
        if (!backup.ok) throw new Error(backup.error.messageKey);
        return backup.data;
      };

      it("gives an empty household the same records and totals", async () => {
        await data(repositories.categories.setPreference({ builtInId: "loan", hidden: true, renamedTo: null }));
        await data(
          repositories.categories.saveCustom({ name: "Alaga", kind: "expense", icon: "package", hidden: false }),
        );
        const read = async () => ({
          total: await total(),
          household: await data(repositories.households.current()),
          members: await data(repositories.members.list()),
          periods: (await data(repositories.billPeriods.listByDueDate())).map(({ id }) => id),
          receipts: (await data(repositories.receipts.list())).map(({ id }) => id),
          categories: await data(repositories.categories.list()),
          budgets: (await data(repositories.budgets.list())).map(({ id }) => id),
        });
        const before = await read();
        const backup = await throughFile(repositories.backups.create(new Date()));

        await data(repositories.households.create({ name: "Empty", displayName: "Ana" }));
        expect(await total()).toEqual({ count: 0, amount: 0 });
        expect(await data(repositories.backups.canRestore())).toBe(true);
        await data(repositories.backups.restore(backup));
        // The server does not know this household until its owner signs in here.
        expect(await read()).toEqual({ ...before, household: { ...before.household, createdBy: null } });
      });

      it("never goes over records that are there", async () => {
        const backup = await throughFile(repositories.backups.create(new Date()));
        await data(repositories.households.create({ name: "Used", displayName: "Ana" }));
        await data(repositories.expenses.save(expense));
        expect(await data(repositories.backups.canRestore())).toBe(false);
        expect(await error(repositories.backups.restore(backup))).toEqual({
          code: "conflict",
          messageKey: "errors:backup.notEmpty",
        });
        expect(await data(repositories.households.current())).toMatchObject({ name: "Used" });
        expect(await total()).toEqual({ count: 1, amount: expense.amountCentavos });
      });

      it("leaves out what was deleted", async () => {
        const saved = await data(repositories.expenses.save(expense));
        await data(repositories.expenses.remove(saved.id));
        const { records } = await data(repositories.backups.create(new Date()));
        expect(records.expenses.map(({ id }) => id)).not.toContain(saved.id);
      });
    });

    describe("a new household", () => {
      it("starts without anyone else's records", async () => {
        const created = await data(repositories.households.create({ name: "Santos household", displayName: "Ana" }));
        expect(await data(repositories.households.current())).toEqual(created);
        expect(await data(repositories.members.list())).toMatchObject([{ displayName: "Ana", role: "owner" }]);
        expect(await data(repositories.bills.list())).toEqual([]);
        expect(await data(repositories.billPeriods.listByDueDate())).toEqual([]);
        expect(await data(repositories.expenses.list())).toEqual([]);
        expect(await data(repositories.receipts.list())).toEqual([]);
        expect(await data(repositories.budgets.list())).toEqual([]);
      });
    });
  });
}
