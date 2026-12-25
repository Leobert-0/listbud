import { addDays } from "@listbud/domain";
import { billPeriodId, dueDatesUntil, PERIODS_AHEAD_DAYS } from "@listbud/ledger";
import { isInRange } from "../dateRange";
import { attempt } from "../local/attempt";
import type { LocalTables } from "../local/localTables";
import type { BillPeriodRepository, BillRepository } from "../repositories";
import { byDueDate, byName } from "./order";

export function createLocalBills({ db, bills, billPeriods }: LocalTables): BillRepository {
  return {
    list: () => attempt("[data/bills.list]", async () => (await bills.list()).sort(byName)),
    get: (id) => attempt("[data/bills.get]", () => bills.find(id)),
    save: (input) => attempt("[data/bills.save]", () => bills.save(input)),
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
        db.transaction("rw", [db.bills, ...billPeriods.tables], async () => {
          const until = addDays(today, PERIODS_AHEAD_DAYS);
          for (const { id: billId, recurrence, defaultAmountCentavos } of await bills.list()) {
            // Deleted ones count as well, or they would come back.
            const existing = new Set(await db.billPeriods.where({ billId }).primaryKeys());
            for (const dueOn of dueDatesUntil(recurrence, until)) {
              const id = billPeriodId(billId, dueOn);
              if (existing.has(id)) continue;
              await billPeriods.save({ id, billId, dueOn, amountCentavos: defaultAmountCentavos, usage: null });
            }
          }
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
