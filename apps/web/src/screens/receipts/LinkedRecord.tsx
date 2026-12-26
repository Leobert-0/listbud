import type { ReceiptRecord } from "@listbud/ledger";
import { ListCard, ListRow, Money } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSlot } from "@/layout/slot";
import { useShortDate } from "@/lib/useShortDate";
import { useToday } from "@/lib/useToday";

const WORDS = { billPeriod: "viewer.bill", payment: "viewer.payment", expense: "viewer.expense" } as const;

/** The record of a receipt, on navy, or in the side panel on white. A tap opens it. */
export function LinkedRecord({ record }: { record: ReceiptRecord }) {
  const { t } = useTranslation("receipts");
  const navigate = useNavigate();
  const slot = useSlot();
  const dateOf = useShortDate(useToday());
  const open = () =>
    record.entity === "expense"
      ? void navigate({ to: "/expenses/$expenseId", params: { expenseId: record.expenseId } })
      : void navigate({ to: "/bills/$billId", params: { billId: record.billId }, search: { due: record.dueOn } });
  const words = t(WORDS[record.entity], { date: dateOf(record.date) });
  if (slot !== "screen") {
    return (
      <ListCard label={words}>
        <ListRow
          title={record.name}
          subtitle={words}
          trailing={record.amount === null ? null : <Money size="row" amount={record.amount} />}
          onPress={open}
        />
      </ListCard>
    );
  }
  return (
    <button
      type="button"
      onClick={open}
      className="flex min-h-16 w-full items-center gap-3 rounded-lg border border-slate-edge bg-slate px-4 py-3 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 wrap-anywhere text-body font-medium">{record.name}</span>
        <span className="block text-caption">{words}</span>
      </span>
      {record.amount === null ? null : (
        <span className="shrink-0 text-body font-medium">
          <Money amount={record.amount} />
        </span>
      )}
    </button>
  );
}
