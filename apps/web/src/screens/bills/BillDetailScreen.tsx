import type { LocalDate } from "@listbud/domain";
import { currentSummary } from "@listbud/ledger";
import { Button, ErrorNote, ListCard, Skeleton } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActionBand } from "@/layout/ActionBand";
import { StackShell } from "@/layout/StackShell";
import { useBillActions, useBillDetail } from "@/lib/billQueries";
import { useCategoryLookup, useCurrentMember } from "@/lib/queries";
import { useShortDate } from "@/lib/useShortDate";
import { useToday } from "@/lib/useToday";
import { AboutBill } from "./AboutBill";
import { AmountSheet } from "./AmountSheet";
import { BillMenu } from "./BillMenu";
import { BillReceipts } from "./BillReceipts";
import { BillTrend } from "./BillTrend";
import { EarlierBills } from "./EarlierBills";
import { PaymentList } from "./PaymentList";
import { PeriodSummary } from "./PeriodSummary";

type Props = { billId: string; due: LocalDate | undefined };

/** M-07 */
export function BillDetailScreen({ billId, due }: Props) {
  const { t } = useTranslation(["bills", "errors"]);
  const today = useToday();
  const detail = useBillDetail(billId, today);
  const member = useCurrentMember();
  const categoryOf = useCategoryLookup();
  const dateOf = useShortDate(today);
  const { setAmount } = useBillActions(today);
  const [amountOpen, setAmountOpen] = useState(false);

  if (detail.isError) {
    return (
      <StackShell title={t("title")}>
        <ErrorNote message={t(detail.error.messageKey)} onRetry={() => void detail.refetch()} />
      </StackShell>
    );
  }
  if (!detail.data || !member) return <Waiting />;

  const { bill, summaries, payments, receipts } = detail.data;
  const summary = summaries.find(({ period }) => period.dueOn === due) ?? currentSummary(summaries);
  const canEdit = member.role !== "viewer";
  const hasAmount = summary !== undefined && summary.period.amountCentavos !== null;
  const ownPayments = payments.filter(({ billPeriodId }) => billPeriodId === summary?.period.id);
  const ownIds = new Set([summary?.period.id, ...ownPayments.map(({ id }) => id)]);
  const editAmount = () => setAmountOpen(true);

  return (
    <StackShell
      title={bill.name}
      action={
        canEdit ? (
          <BillMenu
            bill={bill}
            shownDueOn={summary?.period.dueOn}
            today={today}
            {...(hasAmount && { onChangeAmount: editAmount })}
          />
        ) : null
      }
      footer={
        canEdit && summary && summary.status !== "paid" ? (
          <ActionBand>
            <Button variant="primary" className="w-full" asChild>
              <Link to="/bills/$billId/pay" params={{ billId }} search={{ due: summary.period.dueOn }}>
                {t("pay.action")}
              </Link>
            </Button>
          </ActionBand>
        ) : null
      }
    >
      {summary ? (
        <>
          <div className="grid justify-items-start gap-4">
            <PeriodSummary summary={summary} today={today} />
            {canEdit && !hasAmount ? (
              <Button variant="slate" onClick={editAmount}>
                {t("enterAmount.action")}
              </Button>
            ) : null}
          </div>
          <BillTrend summaries={summaries} until={summary.period.dueOn} />
          <BillReceipts
            periodId={summary.period.id}
            receipts={receipts.filter(({ linkedTo }) => linkedTo && ownIds.has(linkedTo.id))}
            canEdit={canEdit}
          />
          <PaymentList payments={ownPayments} canEdit={canEdit} today={today} />
          <AmountSheet
            open={amountOpen}
            onOpenChange={setAmountOpen}
            period={summary.period}
            usageUnit={categoryOf(bill.categoryId).usageUnit}
            onSave={(change) => {
              setAmountOpen(false);
              void setAmount(summary.period, change);
            }}
          />
        </>
      ) : (
        <p className="text-body-lg">{t("detail.notYet", { date: dateOf(bill.recurrence.firstDueOn) })}</p>
      )}
      <AboutBill bill={bill} usage={summary?.period.usage ?? null} />
      {summary ? <EarlierBills summaries={summaries} before={summary.period.dueOn} today={today} /> : null}
    </StackShell>
  );
}

function Waiting() {
  return (
    <StackShell title="">
      <div aria-busy className="grid gap-8">
        <Skeleton shape="chart" />
        <ListCard>
          <Skeleton shape="row" />
          <Skeleton shape="row" />
        </ListCard>
      </div>
    </StackShell>
  );
}
