import type { Centavos, Month } from "@listbud/domain";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn";
import { useDomainHelpers } from "../../lib/domainHelpers";
import { useLanguage } from "../../lib/useLanguage";
import { Money } from "../money/Money";

/** Heights move in steps of 1/20 of the largest month, for the stepped look. The label has the amount. */
const STEPS = 20;

export type StepMonth = { month: Month; amount: Centavos };
type Props = {
  /** Oldest first. */
  months: readonly StepMonth[];
  /** The one in blue. */
  currentMonth: Month;
  onSelect?: (month: Month) => void;
};

export function StepChart({ months, currentMonth, onSelect }: Props) {
  const { t } = useTranslation("home");
  const largest = Math.max(1, ...months.map(({ amount }) => amount));
  return (
    <ol aria-label={t("spending.chart", { count: months.length })} className="flex">
      {months.map(({ month, amount }) => {
        const column = <Column month={month} amount={amount} largest={largest} isCurrent={month === currentMonth} />;
        return (
          <li key={month} className="group flex min-w-0 flex-1">
            {onSelect ? (
              <button
                type="button"
                aria-current={month === currentMonth}
                onClick={() => onSelect(month)}
                className="w-full"
              >
                {column}
              </button>
            ) : (
              <div className="w-full">{column}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

type ColumnProps = StepMonth & { largest: Centavos; isCurrent: boolean };

function Column({ month, amount, largest, isCurrent }: ColumnProps) {
  const { t } = useTranslation("home");
  const { formatLocalDate } = useDomainHelpers();
  const language = useLanguage();
  const height = (Math.ceil((amount / largest) * STEPS) / STEPS) * 100;
  return (
    <>
      <span
        aria-hidden
        className="flex h-40 items-end overflow-hidden group-first:rounded-l-sm group-last:rounded-r-sm"
      >
        <span className={cn("w-full", isCurrent ? "bg-accent-blue" : "bg-navy")} style={{ height: `${height}%` }} />
      </span>
      <span
        className={cn(
          "mt-2 grid justify-items-center text-center text-micro tabular",
          isCurrent ? "font-semibold text-ink" : "text-mute",
        )}
      >
        <span>{formatLocalDate(`${month}-01`, language, "monthShort")}</span>
        {amount === 0 ? <span>{t("spending.noRecords")}</span> : <Money short amount={amount} />}
      </span>
    </>
  );
}
