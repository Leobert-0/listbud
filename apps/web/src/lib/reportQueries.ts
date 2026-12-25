import type { Bill, BillPeriod, Expense, LocalDate, Payment } from "@listbud/domain";
import { ledgerEntries } from "@listbud/ledger";
import { useQuery } from "@tanstack/react-query";
import { useRepositories } from "@/providers/DataProvider";
import { queryKeys, unwrap } from "./queries";

/** Everything that was ever spent. One reading serves all months, so choosing another month never loads. */
export function useSpending(today: LocalDate) {
  const { bills, billPeriods, payments, expenses, categories, budgets } = useRepositories();
  return useQuery({
    queryKey: queryKeys.ledger.spending(today),
    queryFn: async () => {
      const [billList, periodList, paymentList, expenseList, categoryList, budgetList] = await Promise.all([
        bills.list(),
        billPeriods.listByDueDate(),
        payments.list(),
        expenses.list({ to: today }),
        categories.list(),
        budgets.list(),
      ]);
      const records = { bills: unwrap(billList), payments: unwrap(paymentList), expenses: unwrap(expenseList) };
      return {
        entries: ledgerEntries({ ...records, from: "0001-01-01", to: today }),
        categoryIds: new Set(unwrap(categoryList).map(({ id }) => id)),
        budgets: unwrap(budgetList),
        records: recordFinder({ ...records, periods: unwrap(periodList) }),
      };
    },
  });
}
export type Spending = NonNullable<ReturnType<typeof useSpending>["data"]>;

type Records = { bills: Bill[]; periods: BillPeriod[]; payments: Payment[]; expenses: Expense[] };

/** From the ID of an entry to the names on the screen. */
function recordFinder({ bills, periods, payments, expenses }: Records) {
  const billById = new Map(bills.map((bill) => [bill.id, bill]));
  const periodById = new Map(periods.map((period) => [period.id, period]));
  const paymentById = new Map(payments.map((payment) => [payment.id, payment]));
  const shopById = new Map(expenses.map(({ id, merchant }) => [id, merchant]));
  return {
    bills,
    periods,
    /** Empty when nobody typed it. */
    shopOf: (expenseId: string) => shopById.get(expenseId) ?? "",
    /** Undefined when the bill is gone. */
    billOf: (paymentId: string) => {
      const period = periodById.get(paymentById.get(paymentId)?.billPeriodId ?? "");
      const bill = period && billById.get(period.billId);
      return bill ? { bill, dueOn: period.dueOn } : undefined;
    },
  };
}
