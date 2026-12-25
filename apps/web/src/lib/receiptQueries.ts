import { receiptItems } from "@listbud/ledger";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRepositories } from "@/providers/DataProvider";
import { queryKeys, unwrap } from "./queries";

/** Without an ID it asks for nothing. */
export function useReceipt(id: string | undefined) {
  const { receipts } = useRepositories();
  return useQuery({
    queryKey: queryKeys.receipts.one(id ?? ""),
    queryFn: async () => unwrap(await receipts.get(id ?? "")),
    enabled: id !== undefined,
  });
}

/** Every receipt with the record it belongs to, newest first. */
export function useReceiptItems() {
  const { receipts, bills, billPeriods, payments, expenses } = useRepositories();
  return useQuery({
    queryKey: queryKeys.ledger.receipts,
    queryFn: async () => {
      const [photos, billList, periods, paymentList, expenseList] = await Promise.all([
        receipts.list(),
        bills.list(),
        billPeriods.listByDueDate(),
        payments.list(),
        expenses.list(),
      ]);
      return receiptItems(unwrap(photos), {
        bills: unwrap(billList),
        periods: unwrap(periods),
        payments: unwrap(paymentList),
        expenses: unwrap(expenseList),
      });
    },
  });
}

/** After a photo was saved, linked or deleted. A record shows its photos, so the records are read again too. */
export function useReceiptsChanged(): () => Promise<void> {
  const queryClient = useQueryClient();
  return async () => {
    const changed = [queryKeys.receipts.all, queryKeys.expenses.all, queryKeys.ledger.all];
    await Promise.all(changed.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
  };
}
