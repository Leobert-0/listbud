import type { AskRecords, RecordRef } from "@listbud/agent";
import type { EntityName, LocalDate } from "@listbud/domain";
import { type BillSummary, billSummaries } from "@listbud/ledger";
import { CategoryTile, ExpenseRow, ListCard, ListRow, Money } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { type CategoryLookup, useCategoryLookup } from "@/lib/queries";
import { useShortDate } from "@/lib/useShortDate";
import { BillSummaryRow } from "@/screens/bills/BillSummaryRow";
import { ReceiptThumb } from "@/screens/receipts/ReceiptThumb";

type Props = {
  refs: readonly { entity: EntityName; id: string }[];
  records: AskRecords;
};

/** The records of an answer, the way they are now. One that was deleted since then is left out. */
export function AnswerRecords({ refs, records }: Props) {
  const { t } = useTranslation("ask");
  const navigate = useNavigate();
  const categoryOf = useCategoryLookup();
  const { today } = records;
  const summaries = useMemo(
    () => new Map(billSummaries(records).map((summary) => [summary.period.id, summary])),
    [records],
  );
  const photos = records.receipts.filter(({ id }) => refs.some((ref) => ref.entity === "receipts" && ref.id === id));
  const rows = refs.flatMap(({ entity, id }: { entity: EntityName | RecordRef["entity"]; id: string }) => {
    if (entity === "billPeriods") {
      const summary = summaries.get(id);
      return summary ? [<BillSummaryRow key={id} summary={summary} categoryOf={categoryOf} today={today} />] : [];
    }
    if (entity === "expenses") {
      const expense = records.expenses.find((each) => each.id === id);
      if (!expense) return [];
      const { merchant, categoryId, spentOn, amountCentavos } = expense;
      return [
        <ExpenseRow
          key={id}
          merchant={merchant}
          category={categoryOf(categoryId)}
          date={{ spentOn, today }}
          amount={amountCentavos}
          onPress={() => void navigate({ to: "/expenses/$expenseId", params: { expenseId: id } })}
        />,
      ];
    }
    if (entity === "payments") {
      const payment = records.payments.find((each) => each.id === id);
      const summary = payment && summaries.get(payment.billPeriodId);
      return summary
        ? [<PaymentRow key={id} payment={payment} summary={summary} categoryOf={categoryOf} today={today} />]
        : [];
    }
    return [];
  });
  return (
    <>
      {rows.length > 0 ? <ListCard>{rows}</ListCard> : null}
      {photos.length > 0 ? (
        <ul aria-label={t("receipts")} className="flex flex-wrap gap-2">
          {photos.map((receipt, index) => (
            <ReceiptThumb
              key={receipt.id}
              receipt={receipt}
              number={index + 1}
              onOpen={() => void navigate({ to: "/receipts/$receiptId", params: { receiptId: receipt.id } })}
            />
          ))}
        </ul>
      ) : null}
    </>
  );
}

type PaymentRowProps = {
  payment: AskRecords["payments"][number];
  summary: BillSummary;
  categoryOf: CategoryLookup;
  today: LocalDate;
};

/** It opens the bill that was paid. */
function PaymentRow({ payment, summary: { bill, period }, categoryOf, today }: PaymentRowProps) {
  const { t } = useTranslation("bills");
  const navigate = useNavigate();
  const dateOf = useShortDate(today);
  return (
    <ListRow
      leading={<CategoryTile category={categoryOf(bill.categoryId)} />}
      title={bill.name}
      subtitle={t("paidOn", { date: dateOf(payment.paidOn) })}
      trailing={<Money size="row" amount={payment.amountCentavos} />}
      onPress={() =>
        void navigate({ to: "/bills/$billId", params: { billId: bill.id }, search: { due: period.dueOn } })
      }
    />
  );
}
