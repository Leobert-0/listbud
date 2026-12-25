import type { BillStatus, Centavos, LocalDate } from "@listbud/domain";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useDomainHelpers } from "../../lib/domainHelpers";
import { keepDateTogether } from "../../lib/keepDateTogether";
import { useLanguage } from "../../lib/useLanguage";
import { Button } from "../../primitives/button";
import { Money } from "../money/Money";
import { StatusBadge } from "../status-badge/StatusBadge";

/** From this many days on, a date is clearer than a number of days. */
const WORDS_UNTIL_DAYS = 7;

type NextBill = {
  kind: "bill";
  name: string;
  dueOn: LocalDate;
  today: LocalDate;
  /** Null until the bill arrives. */
  amount: Centavos | null;
  paid: Centavos;
  status: BillStatus;
  moreOverdue: number;
  /** Left out for a viewer. */
  onPay?: () => void;
};
type NothingDue = { kind: "later"; dueOn: LocalDate };
type NoBills = {
  kind: "none";
  /** False for a new household. True when every bill has ended or is paid. */
  hasBills: boolean;
  onAdd?: () => void;
};

/** The one navy card. Home shows the most urgent bill in it. */
export function NextDueCard(props: NextBill | NothingDue | NoBills) {
  const { t } = useTranslation(["home", "bills"]);
  const { formatLocalDate } = useDomainHelpers();
  const language = useLanguage();
  if (props.kind === "bill") return <NextBillCard {...props} />;
  if (props.kind === "later") {
    return (
      <NavyCard title={t("next.later", { date: keepDateTogether(formatLocalDate(props.dueOn, language, "short")) })} />
    );
  }
  return (
    <NavyCard title={props.hasBills ? t("next.nothing") : t("empty.noBills")}>
      {props.onAdd ? (
        <Button variant="slate-on-dark" onClick={props.onAdd}>
          {t("bills:empty.action")}
        </Button>
      ) : null}
    </NavyCard>
  );
}

function NextBillCard({ name, dueOn, today, amount, paid, status, moreOverdue, onPay }: NextBill) {
  const { t } = useTranslation(["home", "bills"]);
  const { daysBetween, formatLocalDate, formatPesos } = useDomainHelpers();
  const language = useLanguage();
  const days = daysBetween(today, dueOn);
  const date = keepDateTogether(formatLocalDate(dueOn, language, "short"));

  const title = () => {
    if (days < 0) return t("next.overdue", { name, count: -days });
    if (days === 0) return t("next.today", { name });
    if (days === 1) return t("next.tomorrow", { name });
    if (days < WORDS_UNTIL_DAYS) return t("next.ahead", { name, count: days });
    return t("next.onDate", { name, date });
  };

  return (
    <NavyCard title={title()}>
      <div className="grid gap-1">
        {amount === null ? (
          <p className="text-body-lg text-on-dark-muted">{t("bills:amount.notSet")}</p>
        ) : (
          <p>
            <Money size="stat-on-dark" amount={amount - paid} />
          </p>
        )}
        {paid > 0 ? (
          <p className="text-body text-on-dark-muted">{t("next.paidSoFar", { amount: formatPesos(paid) })}</p>
        ) : null}
      </div>
      <p className="flex flex-wrap items-center gap-2 text-body text-on-dark-muted">
        <StatusBadge status={status} />
        <span>
          {days < 0 ? t("next.wasDue", { date }) : t("next.due", { date })}
          {moreOverdue > 0 ? `, ${t("next.moreOverdue", { count: moreOverdue })}` : null}
        </span>
      </p>
      {onPay ? (
        <Button variant="slate-on-dark" onClick={onPay}>
          {t("bills:pay.action")}
        </Button>
      ) : null}
    </NavyCard>
  );
}

function NavyCard({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="hl-next-due on-dark grid justify-items-start gap-4">
      <h2 className="wrap-anywhere text-heading-md text-on-dark">{title}</h2>
      {children}
    </section>
  );
}
