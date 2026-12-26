import type { Bill, LocalDate } from "@listbud/domain";
import { ensureBillPeriods, replanBillPeriods } from "@listbud/ledger";
import { isInRange } from "../dateRange";
import { attempt } from "../local/attempt";
import type { LocalTables } from "../local/localTables";
import type { BillPeriodRepository, BillRepository } from "../repositories";
import { byDueDate, byName } from "./order";

export function createLocalBills({ db, bills, billPeriods, payments }: LocalTables): BillRepository {
  const tables = [db.bills, db.payments, ...billPeriods.tables];

  /** Deleted ones are included, because their dates are taken. */
  const latestDueOn = async (billId: string) => {
    const periods = await db.billPeriods.where({ billId }).toArray();
    return (
      periods
        .map(({ dueOn }) => dueOn)
        .sort()
        .at(-1) ?? null
    );
  };
  async function addMissing(bill: Bill, today: LocalDate): Promise<number> {
    const missing = ensureBillPeriods(bill, await latestDueOn(bill.id), today);
    for (const period of missing) await billPeriods.save(period);
    return missing.length;
  }
  async function replan(before: Bill, after: Bill, today: LocalDate): Promise<void> {
    const periods = await db.billPeriods.where({ billId: after.id }).toArray();
    const paid = await Promise.all(periods.map(({ id }) => payments.listBy("billPeriodId", id)));
    const paidPeriodIds = new Set(paid.flat().map(({ billPeriodId }) => billPeriodId));
    const { save, remove } = replanBillPeriods({ before, after, periods, paidPeriodIds, today });
    for (const period of save) await billPeriods.save(period);
    for (const period of remove) {
      await billPeriods.save(period);
      await billPeriods.remove(period.id);
    }
  }

  return {
    list: () => attempt("[data/bills.list]", async () => (await bills.list()).sort(byName)),
    get: (id) => attempt("[data/bills.get]", () => bills.find(id)),
    save: (input, today, options) =>
      attempt("[data/bills.save]", () =>
        db.transaction("rw", tables, async () => {
          const before = input.id === undefined ? undefined : await db.bills.get(input.id);
          const after = await bills.save(input, options);
          if (before) await replan(before, after, today);
          else await addMissing(after, today);
          return after;
        }),
      ),
    end: (id, lastDueOn) =>
      attempt("[data/bills.end]", () =>
        db.transaction("rw", bills.tables, async () => {
          const bill = await bills.find(id);
          return bills.save({ ...bill, recurrence: { ...bill.recurrence, lastDueOn } });
        }),
      ),
    remove: (id) => attempt("[data/bills.remove]", () => bills.remove(id)),
    ensurePeriods: (today) =>
      attempt("[data/bills.ensurePeriods]", () =>
        db.transaction("rw", tables, async () => {
          let made = 0;
          for (const bill of await bills.list()) made += await addMissing(bill, today);
          return made;
        }),
      ),
  };
}

export function createLocalBillPeriods({ db, billPeriods }: LocalTables): BillPeriodRepository {
  return {
    listByDueDate: ({ billId, ...range } = {}) =>
      attempt("[data/billPeriods.listByDueDate]", async () => {
        const rows =
          billId === undefined
            ? await billPeriods.list(range)
            : (await billPeriods.listBy("billId", billId)).filter(({ dueOn }) => isInRange(dueOn, range));
        return rows.sort(byDueDate);
      }),
    get: (id) => attempt("[data/billPeriods.get]", () => billPeriods.find(id)),
    setAmount: (id, change) =>
      attempt("[data/billPeriods.setAmount]", () =>
        db.transaction("rw", billPeriods.tables, async () =>
          billPeriods.save({ ...(await billPeriods.find(id)), ...change }),
        ),
      ),
  };
}
