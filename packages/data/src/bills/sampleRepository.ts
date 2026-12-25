import { addDays, type Bill, type LocalDate, ok, type Result } from "@listbud/domain";
import { billPeriodId, dueDatesUntil, PERIODS_AHEAD_DAYS } from "@listbud/ledger";
import { isInRange } from "../dateRange";
import type { BillPeriodRepository, BillRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";

export function createSampleBills({ bills, billPeriods }: SampleStore): BillRepository {
  function ensurePeriodsOf(bill: Bill, until: LocalDate): Result<void> {
    for (const dueOn of dueDatesUntil(bill.recurrence, until)) {
      const id = billPeriodId(bill.id, dueOn);
      if (billPeriods.find(id).ok) continue;
      const amountCentavos = bill.defaultAmountCentavos;
      const saved = billPeriods.save({ id, billId: bill.id, dueOn, amountCentavos, usage: null });
      if (!saved.ok) return saved;
    }
    return ok(undefined);
  }

  return {
    list: async () => ok(bills.list().sort((a, b) => a.name.localeCompare(b.name))),
    get: async (id) => bills.find(id),
    save: async (input) => bills.save(input),
    async end(id, lastDueOn) {
      const found = bills.find(id);
      if (!found.ok) return found;
      return bills.save({ ...found.data, recurrence: { ...found.data.recurrence, lastDueOn } });
    },
    remove: async (id) => bills.remove(id),
    async ensurePeriods(today) {
      for (const bill of bills.list()) {
        const done = ensurePeriodsOf(bill, addDays(today, PERIODS_AHEAD_DAYS));
        if (!done.ok) return done;
      }
      return ok(undefined);
    },
  };
}

export function createSampleBillPeriods({ billPeriods }: SampleStore): BillPeriodRepository {
  return {
    async listByDueDate(filter = {}) {
      const matches = billPeriods
        .list()
        .filter(({ billId, dueOn }) => isInRange(dueOn, filter) && (filter.billId ?? billId) === billId);
      return ok(matches.sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.id.localeCompare(b.id)));
    },
    get: async (id) => billPeriods.find(id),
    async setAmount(id, change) {
      const found = billPeriods.find(id);
      return found.ok ? billPeriods.save({ ...found.data, ...change }) : found;
    },
  };
}
