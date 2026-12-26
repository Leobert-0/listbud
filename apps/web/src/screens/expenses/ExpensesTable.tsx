import { type Expense, type LocalDate, sumCentavos } from "@listbud/domain";
import { CategoryTile, type Column, DataTable, DateText, Money } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useCategoryLookup, useMembers } from "@/lib/queries";
import { useLastRow, useOpenRecord } from "@/lib/useOpenRecord";

type Props = {
  expenses: readonly Expense[];
  today: LocalDate;
  /** The first of a long list. The total is of all of them. */
  rowsShown: number;
  hasPayer: boolean;
  /** Off where there is little room. The category has its own column. */
  hasIcons: boolean;
  /** An ExpenseEntry. It has five columns, so it needs the payer. */
  entry: ReactNode;
};

/** The expenses of the wide layout, with the total of the filter that is on. */
export function ExpensesTable({ expenses, today, rowsShown, hasPayer, hasIcons, entry }: Props) {
  const { t } = useTranslation("expenses");
  const navigate = useNavigate();
  const categoryOf = useCategoryLookup();
  const members = useMembers();
  const { id: openId } = useOpenRecord("expenseId");
  const lastRow = useLastRow(openId);
  const payerOf = ({ paidBy }: Expense) => members.data?.find(({ userId }) => userId === paidBy)?.displayName ?? "";

  const columns: Column<Expense>[] = [
    {
      id: "date",
      header: t("form.date"),
      sortBy: ({ spentOn }) => spentOn,
      cell: ({ spentOn }) => <DateText date={spentOn} today={today} />,
      total: t("table.total"),
    },
    {
      id: "shop",
      header: t("form.merchant"),
      sortBy: ({ merchant }) => merchant,
      cell: ({ merchant, categoryId }) => (
        <span className="flex items-center gap-3">
          {hasIcons ? <CategoryTile category={categoryOf(categoryId)} /> : null}
          <span className="wrap-anywhere min-w-24 font-medium">{merchant}</span>
        </span>
      ),
    },
    {
      id: "category",
      header: t("form.category"),
      sortBy: ({ categoryId }) => categoryOf(categoryId).name,
      cell: ({ categoryId }) => categoryOf(categoryId).name,
    },
    {
      id: "amount",
      header: t("form.amount"),
      align: "end",
      sortBy: ({ amountCentavos }) => amountCentavos,
      cell: ({ amountCentavos }) => <Money size="row" amount={amountCentavos} />,
      total: <Money size="row" amount={sumCentavos(expenses.map(({ amountCentavos }) => amountCentavos))} />,
    },
    ...(hasPayer ? [{ id: "payer", header: t("detail.by"), sortBy: payerOf, cell: payerOf }] : []),
  ];

  return (
    <DataTable
      label={t("title")}
      columns={columns}
      rows={expenses}
      rowId={({ id }) => id}
      selectedId={openId ?? null}
      startId={lastRow}
      rowsShown={rowsShown}
      entry={entry}
      onSelect={({ id }) =>
        void navigate({ to: "/expenses/$expenseId", params: { expenseId: id }, replace: openId !== undefined })
      }
    />
  );
}
