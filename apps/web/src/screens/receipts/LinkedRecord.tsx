import type { ReceiptRecord } from "@listbud/ledger";
import { Money } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useShortDate } from "@/lib/useShortDate";
import { useToday } from "@/lib/useToday";

const WORDS = { billPeriod: "viewer.bill", payment: "viewer.payment", expense: "viewer.expense" } as const;

/** The record of a receipt, on navy. A tap opens it. */
export function LinkedRecord({ record }: { record: ReceiptRecord }) {
  const { t } = useTranslation("receipts");
  const navigate = useNavigate();
  const dateOf = useShortDate(useToday());
  const open = () =>
    record.entity === "expense"
      ? void navigate({ to: "/expenses/$expenseId", params: { expenseId: record.expenseId } })
      : void navigate({ to: "/bills/$billId", params: { billId: record.billId }, search: { due: record.dueOn } });
  return (
    <button
      type="button"
      onClick={open}
      className="flex min-h-16 w-full items-center gap-3 rounded-lg border border-slate-edge bg-slate px-4 py-3 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 wrap-anywhere text-body font-medium">{record.name}</span>
        <span className="block text-caption">{t(WORDS[record.entity], { date: dateOf(record.date) })}</span>
      </span>
      {record.amount === null ? null : (
        <span className="shrink-0 text-body font-medium">
          <Money amount={record.amount} />
        </span>
      )}
    </button>
  );
}
