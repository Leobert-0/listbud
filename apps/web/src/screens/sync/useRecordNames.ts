import type { SyncedEntity } from "@listbud/data";
import { type LocalDate, todayInManila } from "@listbud/domain";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { queryKeys, unwrap, useCategoryLookup } from "@/lib/queries";
import { useDayName } from "@/lib/useDayName";
import { useRepositories } from "@/providers/DataProvider";
import { useBudgetName } from "@/screens/budgets/useBudgetName";

type Fields = Readonly<Record<string, unknown>>;
export type RecordNames = {
  /** What a person calls it: the shop, the company or the category. */
  nameOf(entity: SyncedEntity, record: Fields): string;
  /** "Expense, Dec 24" */
  kindOf(entity: SyncedEntity, record: Fields): string;
  /** The record that a photo belongs to. */
  linkedName(link: unknown): string | null;
};

const DATE_FIELD: Partial<Record<SyncedEntity, string>> = {
  billPeriods: "dueOn",
  payments: "paidOn",
  expenses: "spentOn",
  receipts: "capturedAt",
};

/** Undefined while the records load. */
export function useRecordNames(): RecordNames | undefined {
  const { t } = useTranslation(["sync", "receipts"]);
  const { bills, billPeriods, payments, expenses } = useRepositories();
  const categoryOf = useCategoryLookup();
  const budgetName = useBudgetName();
  const dayName = useDayName();
  const query = useQuery({
    queryKey: queryKeys.ledger.names,
    queryFn: async () => {
      const [billList, periods, paymentList, expenseList] = await Promise.all([
        bills.list(),
        billPeriods.listByDueDate(),
        payments.list(),
        expenses.list(),
      ]);
      return {
        bills: new Map(unwrap(billList).map((bill) => [bill.id, bill.name])),
        periods: new Map(unwrap(periods).map((period) => [period.id, period.billId])),
        payments: new Map(unwrap(paymentList).map((payment) => [payment.id, payment.billPeriodId])),
        expenses: new Map(unwrap(expenseList).map((expense) => [expense.id, expense])),
      };
    },
  });
  const known = query.data;
  if (!known) return undefined;

  const ofPeriod = (id: string) => known.bills.get(known.periods.get(id) ?? "") ?? t("kind.bills");
  const ofExpense = ({ merchant, categoryId }: Fields) => String(merchant || categoryOf(String(categoryId)).name);

  const names: RecordNames = {
    nameOf(entity, record) {
      switch (entity) {
        case "bills":
          return String(record.name);
        case "billPeriods":
          return known.bills.get(String(record.billId)) ?? t("kind.bills");
        case "payments":
          return ofPeriod(String(record.billPeriodId));
        case "expenses":
          return ofExpense(record);
        case "receipts":
          return names.linkedName(record.linkedTo) ?? t("receipts:filter.unlinked");
        case "customCategories":
          return String(record.name);
        case "categoryPreferences":
          return categoryOf(String(record.builtInId)).name;
        case "budgets":
          return budgetName(record.categoryId === null ? null : String(record.categoryId));
      }
    },
    kindOf(entity, record) {
      const value = record[DATE_FIELD[entity] ?? ""];
      const date: LocalDate = entity === "receipts" ? todayInManila(new Date(String(value))) : String(value);
      return t(`kind.${entity}`, { date: DATE_FIELD[entity] ? dayName(date) : "" });
    },
    linkedName(link) {
      if (link === null || link === undefined) return null;
      const { entity, id } = link as { entity: string; id: string };
      if (entity === "billPeriod") return ofPeriod(id);
      if (entity === "payment") return ofPeriod(known.payments.get(id) ?? "");
      const expense = known.expenses.get(id);
      return expense ? ofExpense(expense) : t("kind.expenses", { date: "" }).replace(/,\s*$/, "");
    },
  };
  return names;
}
