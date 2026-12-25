import { ok, type Receipt, type ReceiptLink, type Result } from "@listbud/domain";
import { type ReceiptItem, receiptItems } from "@listbud/ledger";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/providers/DataProvider";
import { queryKeys, unwrap, useCategoryLookup } from "./queries";
import { useWithUndo } from "./useChange";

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
  const categoryOf = useCategoryLookup();
  const query = useQuery({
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
  // An expense without a shop goes by its category, also in the search.
  const withName = (item: ReceiptItem): ReceiptItem =>
    item.record && !item.record.name
      ? { ...item, record: { ...item.record, name: categoryOf(item.record.categoryId).name } }
      : item;
  return { query, items: (query.data ?? []).map(withName) };
}

/** After a photo was saved, linked or deleted. A record shows its photos, so the records are read again too. */
export function useReceiptsChanged(): () => Promise<void> {
  const queryClient = useQueryClient();
  return async () => {
    const changed = [queryKeys.receipts.all, queryKeys.expenses.all, queryKeys.ledger.all];
    await Promise.all(changed.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
  };
}

/** What a form did to the photos of its record, by the ID of the receipt. */
export type PhotoChanges = { added: readonly string[]; removed: readonly string[] };

/** Safe to do again after a failure. Those that go make room for those that come. */
export function useApplyPhotos(): (changes: PhotoChanges, link: ReceiptLink) => Promise<Result<void>> {
  const { receipts } = useRepositories();
  const changed = useReceiptsChanged();
  return async ({ added, removed }, link) => {
    const work = [...removed.map((id) => ({ id, to: null })), ...added.map((id) => ({ id, to: link }))];
    if (work.length === 0) return ok(undefined);
    for (const { id, to } of work) {
      const result = await receipts.link(id, to);
      if (!result.ok) return result;
    }
    await changed();
    return ok(undefined);
  };
}

/** What the viewer does with a receipt. Both can be undone, so nothing asks first. */
export function useReceiptActions() {
  const { t } = useTranslation("receipts");
  const { receipts } = useRepositories();
  const changed = useReceiptsChanged();
  const { run } = useWithUndo(queryKeys.receipts.all);
  const andTell = (work: () => Promise<Result<unknown>>) => async () => {
    const result = await work();
    if (result.ok) await changed();
    return result;
  };
  return {
    remove: (receipt: Receipt) =>
      run(
        t("done.deleted"),
        andTell(() => receipts.remove(receipt.id)),
        andTell(() => receipts.restore(receipt)),
      ),
    link: ({ id, linkedTo }: Receipt, link: ReceiptLink, name: string) =>
      run(
        t("done.linked", { name }),
        andTell(() => receipts.link(id, link)),
        andTell(() => receipts.link(id, linkedTo)),
      ),
  };
}
