import { type Bill, type LocalDate, ok, type Result } from "@listbud/domain";
import { ensureBillPeriods, replanBillPeriods } from "@listbud/ledger";
import { isInRange } from "../dateRange";
import type { BillPeriodRepository, BillRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";
import { byDueDate, byName } from "./order";

export function createSampleBills({ bills, billPeriods, payments }: SampleStore): BillRepository {
  /** Deleted ones are included, because their dates are taken. */
  const periodsOf = (billId: string) => billPeriods.all().filter((period) => period.billId === billId);

  function addMissing(bill: Bill, today: LocalDate): Result<number> {
    const dueDates = periodsOf(bill.id).map(({ dueOn }) => dueOn);
    const missing = ensureBillPeriods(bill, dueDates.sort().at(-1) ?? null, today);
    for (const period of missing) {
      const saved = billPeriods.save(period);
      if (!saved.ok) return saved;
    }
    return ok(missing.length);
  }

  function replan(before: Bill, after: Bill, today: LocalDate): Result<void> {
    const paidPeriodIds = new Set(payments.list().map(({ billPeriodId }) => billPeriodId));
    const { save, remove } = replanBillPeriods({
      before,
      after,
      periods: periodsOf(after.id),
      paidPeriodIds,
      today,
    });
    for (const period of [...save, ...remove]) {
      const saved = billPeriods.save(period);
      if (!saved.ok) return saved;
    }
    for (const { id } of remove) billPeriods.remove(id);
    return ok(undefined);
  }

  return {
    list: async () => ok(bills.list().sort(byName)),
    get: async (id) => bills.find(id),
    async save(input, today) {
      const before = bills.all().find(({ id }) => id === input.id);
      const saved = bills.save(input);
      if (!saved.ok) return saved;
      const planned = before ? replan(before, saved.data, today) : addMissing(saved.data, today);
      return planned.ok ? saved : planned;
    },
    async end(id, lastDueOn) {
      const found = bills.find(id);
      if (!found.ok) return found;
      return bills.save({ ...found.data, recurrence: { ...found.data.recurrence, lastDueOn } });
    },
    remove: async (id) => bills.remove(id),
    async ensurePeriods(today) {
      let made = 0;
      for (const bill of bills.list()) {
        const added = addMissing(bill, today);
        if (!added.ok) return added;
        made += added.data;
      }
      return ok(made);
    },
  };
}

export function createSampleBillPeriods({ billPeriods }: SampleStore): BillPeriodRepository {
  return {
    async listByDueDate(filter = {}) {
      const matches = billPeriods
        .list()
        .filter(({ billId, dueOn }) => isInRange(dueOn, filter) && (filter.billId ?? billId) === billId);
      return ok(matches.sort(byDueDate));
    },
    get: async (id) => billPeriods.find(id),
    async setAmount(id, change) {
      const found = billPeriods.find(id);
      return found.ok ? billPeriods.save({ ...found.data, ...change }) : found;
    },
  };
}
