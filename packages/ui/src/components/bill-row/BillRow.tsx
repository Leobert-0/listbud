import type { BillStatus, Centavos, LocalDate } from "@listbud/domain";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { useDomainHelpers } from "../../lib/domainHelpers";
import { keepDateTogether } from "../../lib/keepDateTogether";
import { useLanguage } from "../../lib/useLanguage";
import { CategoryTile } from "../category-tile/CategoryTile";
import { DateText } from "../date-text/DateText";
import { ListRow } from "../list/ListRow";
import { Money } from "../money/Money";
import { StatusBadge } from "../status-badge/StatusBadge";

type Props = {
  name: string;
  category: ComponentProps<typeof CategoryTile>["category"];
  dueOn: LocalDate;
  today: LocalDate;
  /** Null until the bill arrives. */
  amount: Centavos | null;
  /** What was paid so far. A part-paid bill shows what is left. */
  paid?: Centavos;
  /** The day of the last payment, for a paid bill. */
  paidOn?: LocalDate | null;
  status: BillStatus;
  onPress?: () => void;
};

export function BillRow({ name, category, dueOn, today, amount, paid = 0, paidOn = null, status, onPress }: Props) {
  const { t } = useTranslation(["common", "bills"]);
  const { daysBetween, formatLocalDate, formatPesos } = useDomainHelpers();
  const language = useLanguage();
  const partPaid = amount !== null && paid > 0 && paid < amount;
  return (
    <ListRow
      leading={<CategoryTile category={category} />}
      title={name}
      subtitle={
        status === "overdue" ? (
          t("day.overdue", { count: daysBetween(dueOn, today) })
        ) : status === "paid" && paidOn ? (
          t("bills:paidOn", { date: keepDateTogether(formatLocalDate(paidOn, language, "short")) })
        ) : (
          <DateText date={dueOn} today={today} />
        )
      }
      trailing={
        <>
          {amount === null ? (
            <span className="text-caption text-mute">{t("bills:amount.notSet")}</span>
          ) : partPaid ? (
            <span className="max-w-28 text-right font-medium text-body text-ink tabular">
              {t("bills:amount.left", { amount: formatPesos(amount - paid) })}
            </span>
          ) : (
            <Money size="row" amount={amount} />
          )}
          <StatusBadge status={status} />
        </>
      }
      {...(onPress && { onPress })}
    />
  );
}
