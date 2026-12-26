import { type BackupRecords, newId } from "@listbud/domain";

type Move = {
  householdId: string;
  /** Who this person was on the device, and who they are now. */
  person: { from: string | undefined; to: string };
  /** For records whose IDs may be on the server already, in another household. */
  newIds: boolean;
};

const isAccountId = (id: string) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);

/** The server knows people by the ID of their account. Somebody who only had a name on this device is left out. */
export function payerAfter(paidBy: string | null, { from, to }: Move["person"]): string | null {
  if (paidBy === null || paidBy === from) return paidBy === null ? null : to;
  return isAccountId(paidBy) ? paidBy : null;
}

/** The same records in another household, as new ones. The second value has the new ID of every receipt. */
export function movedRecords(
  records: BackupRecords,
  { householdId, person, newIds }: Move,
): { records: BackupRecords; receiptIds: Map<string, string> } {
  const ids = new Map<string, string>();
  const idOf = (id: string): string => {
    if (!newIds) return id;
    const known = ids.get(id) ?? newId();
    ids.set(id, known);
    return known;
  };
  const move = <T extends { id: string }>(record: T): T => ({ ...record, id: idOf(record.id), householdId, rev: 0 });
  /** Of a built-in category the ID is its name, and it stays. */
  const customIds = new Set(records.customCategories.map(({ id }) => id));
  const categoryOf = (id: string) => (customIds.has(id) ? idOf(id) : id);

  // The ID of a period comes from its bill and its date.
  const billPeriods = records.billPeriods.map((period) => {
    const billId = idOf(period.billId);
    const id = `${billId}_${period.dueOn}`;
    ids.set(period.id, id);
    return { ...period, id, billId, householdId, rev: 0 };
  });
  const receipts = records.receipts.map((receipt) => ({
    ...move(receipt),
    linkedTo: receipt.linkedTo && { ...receipt.linkedTo, id: idOf(receipt.linkedTo.id) },
    uploadStatus: "local" as const,
    remotePath: null,
  }));

  return {
    records: {
      bills: records.bills.map((bill) => ({ ...move(bill), categoryId: categoryOf(bill.categoryId) })),
      billPeriods,
      payments: records.payments.map((payment) => ({
        ...move(payment),
        billPeriodId: ids.get(payment.billPeriodId) ?? payment.billPeriodId,
        paidBy: payerAfter(payment.paidBy, person),
      })),
      expenses: records.expenses.map((expense) => ({
        ...move(expense),
        categoryId: categoryOf(expense.categoryId),
        paidBy: payerAfter(expense.paidBy, person),
      })),
      receipts,
      customCategories: records.customCategories.map(move),
      categoryPreferences: records.categoryPreferences.map((preference) => ({ ...preference, householdId, rev: 0 })),
      budgets: records.budgets.map((budget) => ({
        ...move(budget),
        categoryId: budget.categoryId && categoryOf(budget.categoryId),
      })),
    },
    receiptIds: new Map(records.receipts.map(({ id }) => [id, idOf(id)])),
  };
}
