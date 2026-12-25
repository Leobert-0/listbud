import { ok } from "@listbud/domain";
import { isInRange, newestFirst } from "../dateRange";
import type { PaymentRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";

export function createSamplePayments({ payments, billPeriods }: SampleStore): PaymentRepository {
  const sorted = () => payments.list().sort(newestFirst(({ paidOn }) => paidOn));
  return {
    list: async (range) => ok(sorted().filter(({ paidOn }) => isInRange(paidOn, range))),
    listByPeriod: async (periodId) => ok(sorted().filter(({ billPeriodId }) => billPeriodId === periodId)),
    async record(input) {
      const period = billPeriods.find(input.billPeriodId);
      if (!period.ok) return period;
      const payment = payments.save(input);
      if (!payment.ok || period.data.amountCentavos !== null) return payment;
      const priced = billPeriods.save({ ...period.data, amountCentavos: payment.data.amountCentavos });
      return priced.ok ? payment : priced;
    },
    remove: async (id) => payments.remove(id),
  };
}
