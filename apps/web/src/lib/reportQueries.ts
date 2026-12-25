import type { LocalDate } from "@listbud/domain";
import { ledgerEntries } from "@listbud/ledger";
import { useQuery } from "@tanstack/react-query";
import { useRepositories } from "@/providers/DataProvider";
import { queryKeys, unwrap } from "./queries";

/** Everything that was ever spent. One reading serves all months, so choosing another month never loads. */
export function useSpending(today: LocalDate) {
  const { bills, payments, expenses, categories } = useRepositories();
  return useQuery({
    queryKey: queryKeys.ledger.spending(today),
    queryFn: async () => {
      const [billList, paymentList, expenseList, categoryList] = await Promise.all([
        bills.list(),
        payments.list(),
        expenses.list({ to: today }),
        categories.list(),
      ]);
      const records = { bills: unwrap(billList), payments: unwrap(paymentList), expenses: unwrap(expenseList) };
      return {
        entries: ledgerEntries({ ...records, from: "0001-01-01", to: today }),
        categoryIds: new Set(unwrap(categoryList).map(({ id }) => id)),
      };
    },
  });
}
