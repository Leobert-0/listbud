import { daysBetween, formatPesos, type LocalDate } from "@listbud/domain";
import { type BillSummary, balance } from "@listbud/ledger";
import { Money, StatusBadge, Swap } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { useShortDate } from "@/lib/useShortDate";

/** From this many days on, the date is enough. */
const WORDS_UNTIL_DAYS = 7;

/** The amount, the status and the date. A payment changes them while the person watches. */
export function PeriodSummary({ summary, today }: { summary: BillSummary; today: LocalDate }) {
  const { t } = useTranslation("bills");
  const dateOf = useShortDate(today);
  const { bill, period, paidCentavos, status } = summary;
  const amount = period.amountCentavos;
  const { lastDueOn } = bill.recurrence;
  return (
    <div className="grid justify-items-start gap-3">
      {amount === null ? (
        <p className="text-body-lg text-mute">{t("amount.notSet")}</p>
      ) : (
        <p>
          <Money size="stat" amount={amount} />
        </p>
      )}
      <p className="flex flex-wrap items-center gap-2 text-body">
        <Swap id={status}>
          <StatusBadge status={status} />
        </Swap>
        <DueWords summary={summary} today={today} />
      </p>
      {amount !== null && paidCentavos > 0 && paidCentavos < amount ? (
        <p className="text-body text-ink">
          {t("detail.partPaid", { paid: formatPesos(paidCentavos), left: formatPesos(balance(amount, paidCentavos)) })}
        </p>
      ) : null}
      {lastDueOn ? <p className="text-body">{t("detail.ended", { date: dateOf(lastDueOn) })}</p> : null}
    </div>
  );
}

/** "Due in 3 days, Dec 28" */
export function DueWords({ summary: { period, paidOn, status }, today }: { summary: BillSummary; today: LocalDate }) {
  const { t } = useTranslation("bills");
  const dateOf = useShortDate(today);
  const words = () => {
    if (status === "paid" && paidOn) return t("paidOn", { date: dateOf(paidOn) });
    const date = dateOf(period.dueOn);
    const days = daysBetween(today, period.dueOn);
    if (days < 0) return t("due.overdue", { count: -days, date });
    if (days === 0) return t("due.today", { date });
    if (days === 1) return t("due.tomorrow", { date });
    return days < WORDS_UNTIL_DAYS ? t("due.ahead", { count: days, date }) : t("due.on", { date });
  };
  return <span>{words()}</span>;
}
