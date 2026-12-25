import type { Bill, BillPeriod, LocalDate, Payment, PaymentInput, Result, Usage } from "@listbud/domain";
import { billPeriodId, billSummaries } from "@listbud/ledger";
import { toast } from "@listbud/ui";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/providers/DataProvider";
import type { BillToSave } from "@/screens/bills/billForm";
import { queryKeys, unwrap } from "./queries";

/** After any change to bills or payments. */
function useRefreshBills() {
  const queryClient = useQueryClient();
  /**
   * With `whenShown`, the screen that comes next opens with the old numbers and then changes.
   * That is what lets the badge and the total move after a payment.
   */
  return ({ whenShown = false } = {}) =>
    Promise.all(
      [queryKeys.bills.all, queryKeys.ledger.all].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey, refetchType: whenShown ? "none" : "active" }),
      ),
    );
}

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
      const [found, periodList, paymentList] = await Promise.all([
        repositories.bills.get(id),
        repositories.billPeriods.listByDueDate({ billId: id }),
        repositories.payments.list(),
      ]);
      const bill = unwrap(found);
      const allPayments = unwrap(paymentList);
      const periods = unwrap(periodList);
      const ownIds = new Set(periods.map((period) => period.id));
      const payments = allPayments.filter(({ billPeriodId: periodId }) => ownIds.has(periodId));
      return {
        bill,
        summaries: billSummaries({ bills: [bill], periods, payments, today }),
        /** Newest first. */
        payments,
        /** What a new payment starts with. */
        lastMethod: (payments[0] ?? allPayments[0])?.method ?? "cash",
      };
    },
  });
}

export function useSaveBill(today: LocalDate) {
  const { bills, billPeriods } = useRepositories();
  const refresh = useRefreshBills();
  return useMutation({
    mutationFn: async ({ input, firstAmountCentavos }: BillToSave) => {
      const bill = unwrap(await bills.save(input));
      unwrap(await bills.ensurePeriods(today));
      if (firstAmountCentavos !== null) {
        const first = billPeriodId(bill.id, bill.recurrence.firstDueOn);
        unwrap(await billPeriods.setAmount(first, { amountCentavos: firstAmountCentavos, usage: null }));
      }
      return bill;
    },
    onSuccess: () => refresh(),
  });
}

/** Does it at once and offers Undo. A failure says why, in the same place. */
function useWithUndo() {
  const { t } = useTranslation(["common", "errors"]);
  const refresh = useRefreshBills();
  const attempt = async (work: () => Promise<Result<unknown>>): Promise<boolean> => {
    const result = await work();
    if (result.ok) await refresh();
    else toast.error(t(result.error.messageKey));
    return result.ok;
  };
  const offerUndo = (message: string, undo: () => Promise<Result<unknown>>) =>
    toast(message, { action: { label: t("action.undo"), onClick: () => void attempt(undo) } });
  return {
    offerUndo,
    run: async (message: string, work: () => Promise<Result<unknown>>, undo: () => Promise<Result<unknown>>) => {
      if (await attempt(work)) offerUndo(message, undo);
    },
  };
}

type AmountChange = { amountCentavos: number; usage: Usage | null };

/** What the menus of a bill and of a payment do. Everything here can be undone, so nothing asks first. */
export function useBillActions(today: LocalDate) {
  const { t } = useTranslation("bills");
  const { bills, billPeriods, payments } = useRepositories();
  const { run } = useWithUndo();
  const restore = (bill: Bill) => () => bills.save(bill);
  return {
    end: (bill: Bill, lastDueOn: LocalDate, date: string) =>
      run(t("done.ended", { date }), () => bills.end(bill.id, lastDueOn), restore(bill)),
    restart: (bill: Bill) =>
      run(
        t("done.restarted"),
        async () => {
          const saved = await bills.save({ ...bill, recurrence: { ...bill.recurrence, lastDueOn: null } });
          return saved.ok ? bills.ensurePeriods(today) : saved;
        },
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
export function useRecordPayment(period: BillPeriod) {
  const { t } = useTranslation("bills");
  const { payments, billPeriods } = useRepositories();
  const refresh = useRefreshBills();
  const { offerUndo } = useWithUndo();
  return useMutation({
    mutationFn: async (input: PaymentInput) => unwrap(await payments.record(input)),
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
