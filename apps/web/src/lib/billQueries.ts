import type { Bill, BillPeriod, LocalDate, Payment, PaymentInput, Usage } from "@listbud/domain";
import { billPeriodId, billSummaries } from "@listbud/ledger";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/providers/DataProvider";
import type { BillToSave } from "@/screens/bills/billForm";
import { queryKeys, unwrap } from "./queries";
import { type PhotoChanges, useApplyPhotos } from "./receiptQueries";
import { useRefresh, useWithUndo } from "./useChange";

export function useBill(id: string) {
  const repositories = useRepositories();
  return useQuery({
    queryKey: queryKeys.bills.one(id),
    queryFn: async () => unwrap(await repositories.bills.get(id)),
  });
}

/** One bill with all its due dates and payments. */
export function useBillDetail(id: string, today: LocalDate) {
  const repositories = useRepositories();
  return useQuery({
    queryKey: queryKeys.ledger.bill(id, today),
    queryFn: async () => {
      const [found, periodList, paymentList, photos] = await Promise.all([
        repositories.bills.get(id),
        repositories.billPeriods.listByDueDate({ billId: id }),
        repositories.payments.list(),
        repositories.receipts.list(),
      ]);
      const bill = unwrap(found);
      const allPayments = unwrap(paymentList);
      const periods = unwrap(periodList);
      const ownIds = new Set(periods.map((period) => period.id));
      const payments = allPayments.filter(({ billPeriodId: periodId }) => ownIds.has(periodId));
      const paymentIds = new Set(payments.map((payment) => payment.id));
      return {
        bill,
        summaries: billSummaries({ bills: [bill], periods, payments, today }),
        /** Newest first. */
        payments,
        /** What a new payment starts with. */
        lastMethod: (payments[0] ?? allPayments[0])?.method ?? "cash",
        /** Of its due dates and its payments, the first photo first. */
        receipts: unwrap(photos)
          .filter(({ linkedTo }) => linkedTo && (ownIds.has(linkedTo.id) || paymentIds.has(linkedTo.id)))
          .toReversed(),
      };
    },
  });
}

const LATEST_PAYMENTS = 30;

/** The newest payments of all bills. An older one is found on its bill. */
export function useLatestPayments() {
  const repositories = useRepositories();
  return useQuery({
    queryKey: queryKeys.ledger.payments,
    queryFn: async () => {
      const [bills, periods, payments] = await Promise.all([
        repositories.bills.list(),
        repositories.billPeriods.listByDueDate(),
        repositories.payments.list(),
      ]);
      const billOf = new Map(unwrap(bills).map((bill) => [bill.id, bill]));
      const billIdOf = new Map(unwrap(periods).map(({ id, billId }) => [id, billId]));
      return unwrap(payments)
        .flatMap((payment) => {
          const bill = billOf.get(billIdOf.get(payment.billPeriodId) ?? "");
          return bill ? [{ payment, bill }] : [];
        })
        .slice(0, LATEST_PAYMENTS);
    },
  });
}

/** `photos` belong to the first due date. */
/** `basedOn` is the `updatedAt` that the form started from. */
export function useSaveBill(today: LocalDate, photos: PhotoChanges, basedOn?: string) {
  const { bills, billPeriods } = useRepositories();
  const applyPhotos = useApplyPhotos();
  const refresh = useRefresh(queryKeys.bills.all);
  return useMutation({
    mutationFn: async ({ input, firstAmountCentavos }: BillToSave) => {
      const bill = unwrap(await bills.save(input, today, { basedOn }));
      const first = billPeriodId(bill.id, bill.recurrence.firstDueOn);
      if (firstAmountCentavos !== null) {
        unwrap(await billPeriods.setAmount(first, { amountCentavos: firstAmountCentavos, usage: null }));
      }
      unwrap(await applyPhotos(photos, { entity: "billPeriod", id: first }));
      return bill;
    },
    onSuccess: () => refresh(),
  });
}

type AmountChange = { amountCentavos: number; usage: Usage | null };

/** What the menus of a bill and of a payment do. Everything here can be undone, so nothing asks first. */
export function useBillActions(today: LocalDate) {
  const { t } = useTranslation("bills");
  const { bills, billPeriods, payments } = useRepositories();
  const { run } = useWithUndo(queryKeys.bills.all);
  const restore = (bill: Bill) => () => bills.save(bill, today);
  return {
    end: (bill: Bill, lastDueOn: LocalDate, date: string) =>
      run(t("done.ended", { date }), () => bills.end(bill.id, lastDueOn), restore(bill)),
    restart: (bill: Bill) =>
      run(
        t("done.restarted"),
        () => bills.save({ ...bill, recurrence: { ...bill.recurrence, lastDueOn: null } }, today),
        restore(bill),
      ),
    remove: (bill: Bill) => run(t("done.deleted"), () => bills.remove(bill.id), restore(bill)),
    setAmount: ({ id, amountCentavos, usage }: BillPeriod, change: AmountChange) =>
      run(
        t("done.amountSaved"),
        () => billPeriods.setAmount(id, change),
        () => billPeriods.setAmount(id, { amountCentavos, usage }),
      ),
    removePayment: (payment: Payment) =>
      run(
        t("done.paymentDeleted"),
        () => payments.remove(payment.id),
        () => payments.record(payment),
      ),
  };
}

/** Saves a payment, and leaves the change for the screen that comes next to show. */
export function useRecordPayment(period: BillPeriod, photos: PhotoChanges) {
  const { t } = useTranslation("bills");
  const applyPhotos = useApplyPhotos();
  const { payments, billPeriods } = useRepositories();
  const refresh = useRefresh(queryKeys.bills.all);
  const { offerUndo } = useWithUndo(queryKeys.bills.all);
  return useMutation({
    // Both can be done again after a failure, because the IDs stay the same.
    mutationFn: async (input: PaymentInput) => {
      const payment = unwrap(await payments.record(input));
      unwrap(await applyPhotos(photos, { entity: "payment", id: payment.id }));
      return payment;
    },
    onSuccess: async (payment) => {
      await refresh({ whenShown: true });
      offerUndo(t("done.paymentSaved"), async () => {
        const removed = await payments.remove(payment.id);
        // The payment had set the amount, so that goes too.
        if (!removed.ok || period.amountCentavos !== null) return removed;
        return billPeriods.setAmount(period.id, { amountCentavos: null, usage: period.usage });
      });
    },
  });
}
