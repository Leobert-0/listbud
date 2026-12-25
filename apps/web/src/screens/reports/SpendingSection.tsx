import type { Centavos, LocalDate, Month } from "@listbud/domain";
import { type MonthTotal, monthOf } from "@listbud/ledger";
import { Card, Money, StepChart } from "@listbud/ui";
import { Trans, useTranslation } from "react-i18next";
import { useMonthTitle } from "@/lib/useMonthTitle";

type Props = {
  /** The one that the title is about, and that is blue in the chart. */
  month: Month;
  today: LocalDate;
  /** Six, oldest first. */
  months: readonly MonthTotal[];
  spent: Centavos;
  earlier: MonthTotal | null;
  onSelect: (month: Month) => void;
};

/** The title is the fact itself. Left out until there is something to add up. */
export function SpendingSection({ month, today, months, spent, earlier, onSelect }: Props) {
  const { t } = useTranslation("home");
  const titleOf = useMonthTitle(today);
  const isOver = month !== monthOf(today);
  if (months.every(({ amount }) => amount === 0)) return null;
  return (
    <section className="grid gap-3">
      <div className="grid gap-1">
        <h2 className="text-heading-md">
          <Trans
            t={t}
            i18nKey={isOver ? "spending.titleOver" : "spending.title"}
            values={{ month: titleOf(month) }}
            components={{ amount: <Money amount={spent} /> }}
          />
        </h2>
        {earlier ? (
          <Comparison isOver={isOver} difference={spent - earlier.amount} month={titleOf(earlier.month)} />
        ) : (
          <p>{t("spending.noComparison")}</p>
        )}
      </div>
      <Card>
        <StepChart months={months} currentMonth={month} onSelect={onSelect} />
      </Card>
    </section>
  );
}

const WORDS = {
  /** With the same days of the month before. */
  soFar: { less: "spending.less", more: "spending.more", same: "spending.same" },
  whole: { less: "spending.lessOver", more: "spending.moreOver", same: "spending.sameOver" },
} as const;

type ComparisonProps = { isOver: boolean; difference: Centavos; month: string };

/** In words and in one colour: spending less is not always good. */
function Comparison({ isOver, difference, month }: ComparisonProps) {
  const { t } = useTranslation("home");
  const words = WORDS[isOver ? "whole" : "soFar"];
  if (difference === 0) return <p>{t(words.same, { month })}</p>;
  return (
    <p>
      <Trans
        t={t}
        i18nKey={difference < 0 ? words.less : words.more}
        values={{ month }}
        components={{ amount: <Money amount={Math.abs(difference)} /> }}
      />
    </p>
  );
}
