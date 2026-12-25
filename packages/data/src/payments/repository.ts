import { newestFirst } from "../dateRange";
import { attempt } from "../local/attempt";
import type { LocalTables } from "../local/localTables";
import type { PaymentRepository } from "../repositories";

const newestPaymentFirst = newestFirst<{ id: string; paidOn: string }>(({ paidOn }) => paidOn);

export function createLocalPayments({ db, payments, billPeriods }: LocalTables): PaymentRepository {
  return {
    list: (range) => attempt("[data/payments.list]", async () => (await payments.list(range)).sort(newestPaymentFirst)),
    listByPeriod: (periodId) =>
      attempt("[data/payments.listByPeriod]", async () =>
        (await payments.listBy("billPeriodId", periodId)).sort(newestPaymentFirst),
      ),
    record: (input) =>
      attempt("[data/payments.record]", () =>
        db.transaction("rw", [db.billPeriods, ...payments.tables], async () => {
          const period = await billPeriods.find(input.billPeriodId);
          const payment = await payments.save(input);
          if (period.amountCentavos === null) {
            await billPeriods.save({ ...period, amountCentavos: payment.amountCentavos });
          }
          return payment;
        }),
      ),
    remove: (id) => attempt("[data/payments.remove]", () => payments.remove(id)),
  };
}
