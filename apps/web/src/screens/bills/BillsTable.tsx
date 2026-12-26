import { formatPesos, type LocalDate } from "@listbud/domain";
import { type BillSummary, balance, currentSummary } from "@listbud/ledger";
import { CategoryTile, type Column, DataTable, DateText, Money, StatusBadge } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { type CategoryLookup, useCategoryLookup } from "@/lib/queries";
import { useLastRow, useOpenRecord } from "@/lib/useOpenRecord";

type ColumnId = "name" | "category" | "due" | "amount" | "left" | "toPay" | "status";
type Props = {
  label: string;
  summaries: readonly BillSummary[];
  columns: readonly ColumnId[];
  today: LocalDate;
  /** The first of a long list. */
  rowsShown?: number;
};

/** The bills of the wide layout. A row opens the bill at its due date, as in the lists of a phone. */
export function BillsTable({ label, summaries, columns, today, rowsShown }: Props) {
  const navigate = useNavigate();
  const { id, due } = useOpenRecord("billId");
  const own = summaries.filter(({ bill }) => bill.id === id);
  const open = own.find(({ period }) => period.dueOn === due) ?? currentSummary(own);
  const lastRow = useLastRow(open?.period.id);
  const all = useBillColumns(useCategoryLookup(), today);
  return (
    <DataTable
      label={label}
      columns={columns.map((id) => all[id])}
      rows={summaries}
      rowId={({ period }) => period.id}
      selectedId={open?.period.id ?? null}
      startId={lastRow}
      {...(rowsShown !== undefined && { rowsShown })}
      onSelect={({ bill, period }) =>
        void navigate({
          to: "/bills/$billId",
          params: { billId: bill.id },
          search: { due: period.dueOn },
          replace: id !== undefined,
        })
      }
    />
  );
}

/** From what needs attention to what is done. */
const STATUS_ORDER = { overdue: 0, "due-soon": 1, upcoming: 2, paid: 3 } as const;

function useBillColumns(categoryOf: CategoryLookup, today: LocalDate): Record<ColumnId, Column<BillSummary>> {
  const { t } = useTranslation("bills");
  const left = ({ period, paidCentavos }: BillSummary) => balance(period.amountCentavos, paidCentavos);
  const notSet = <span className="text-caption text-mute">{t("amount.notSet")}</span>;
  return {
    name: {
      id: "name",
      header: t("table.name"),
      sortBy: ({ bill }) => bill.name,
      cell: ({ bill }) => (
        <span className="flex items-center gap-3">
          <CategoryTile category={categoryOf(bill.categoryId)} />
          <span className="wrap-anywhere min-w-28 font-medium">{bill.name}</span>
        </span>
      ),
    },
    category: {
      id: "category",
      header: t("table.category"),
      sortBy: ({ bill }) => categoryOf(bill.categoryId).name,
      cell: ({ bill }) => categoryOf(bill.categoryId).name,
    },
    due: {
      id: "due",
      header: t("table.due"),
      sortBy: ({ period }) => period.dueOn,
      cell: ({ period }) => <DateText date={period.dueOn} today={today} />,
    },
    amount: {
      id: "amount",
      header: t("table.amount"),
      align: "end",
      sortBy: ({ period }) => period.amountCentavos ?? -1,
      cell: ({ period }) =>
        period.amountCentavos === null ? notSet : <Money size="row" amount={period.amountCentavos} />,
    },
    left: {
      id: "left",
      header: t("table.left"),
      align: "end",
      sortBy: (summary) => left(summary) ?? -1,
      cell: (summary) => {
        const amount = left(summary);
        return amount === null ? notSet : <Money amount={amount} />;
      },
    },
    toPay: {
      id: "toPay",
      header: t("table.amount"),
      align: "end",
      cell: (summary) => {
        const { amountCentavos } = summary.period;
        if (amountCentavos === null) return notSet;
        const rest = left(summary);
        // Paid in part: only what is left, and it says so.
        if (!rest || rest === amountCentavos) return <Money size="row" amount={amountCentavos} />;
        return <span className="font-medium">{t("amount.left", { amount: formatPesos(rest) })}</span>;
      },
    },
    status: {
      id: "status",
      header: t("table.status"),
      sortBy: ({ status }) => STATUS_ORDER[status],
      cell: ({ status }) => <StatusBadge status={status} />,
    },
  };
}
