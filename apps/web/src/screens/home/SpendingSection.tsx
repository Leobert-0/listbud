import { formatLocalDate, type LocalDate } from "@listbud/domain";
import { firstDayOf, type MonthTotal, monthOf } from "@listbud/ledger";
import { Card, Money, StepChart } from "@listbud/ui";
import { Trans, useTranslation } from "react-i18next";
import { usePreferences } from "@/stores/preferences";

type Props = {
  today: LocalDate;
  /** Six, oldest first. */
  months: readonly MonthTotal[];
  sameDaysLastMonth: MonthTotal | null;
};

/** The title is the fact itself. Left out until there is something to add up. */
export function SpendingSection({ today, months, sameDaysLastMonth }: Props) {
  const { t } = useTranslation("home");
  const language = usePreferences((state) => state.language);
  const spent = months.at(-1)?.amount ?? 0;
  if (months.every(({ amount }) => amount === 0)) return null;

  const nameOf = (month: string) => formatLocalDate(firstDayOf(month), language, "monthLong");
  return (
    <section className="grid gap-3">
      <div className="grid gap-1">
        <h2 className="text-heading-md">
          <Trans
            t={t}
            i18nKey="spending.title"
            values={{ month: nameOf(monthOf(today)) }}
            components={{ amount: <Money amount={spent} /> }}
          />
        </h2>
        <Comparison spent={spent} earlier={sameDaysLastMonth} nameOf={nameOf} />
      </div>
      <Card>
        <StepChart months={months} currentMonth={monthOf(today)} />
      </Card>
    </section>
  );
}

type ComparisonProps = { spent: number; earlier: MonthTotal | null; nameOf: (month: string) => string };

/** In words and in one colour: spending less is not always good. */
function Comparison({ spent, earlier, nameOf }: ComparisonProps) {
  const { t } = useTranslation("home");
  if (!earlier) return <p>{t("spending.noComparison")}</p>;
  const month = nameOf(earlier.month);
  if (spent === earlier.amount) return <p>{t("spending.same", { month })}</p>;
  return (
    <p>
      <Trans
        t={t}
        i18nKey={spent < earlier.amount ? "spending.less" : "spending.more"}
        values={{ month }}
        components={{ amount: <Money amount={Math.abs(spent - earlier.amount)} /> }}
      />
    </p>
  );
}
