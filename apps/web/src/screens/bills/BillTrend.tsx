import { formatLocalDate, type LocalDate } from "@listbud/domain";
import type { BillSummary } from "@listbud/ledger";
import { Card, SectionHeading, TrendChart } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { usePreferences } from "@/stores/preferences";

const BILLS = 6;
/** One point is not a trend. */
const FEWEST = 2;

type Props = { summaries: readonly BillSummary[]; until: LocalDate };

/** The amounts up to the bill on the screen, and the usage of the ones that have it. */
export function BillTrend({ summaries, until }: Props) {
  const { t } = useTranslation("bills");
  const language = usePreferences((state) => state.language);
  const last = summaries
    .filter(({ period }) => period.dueOn <= until && period.amountCentavos !== null)
    .sort((a, b) => a.period.dueOn.localeCompare(b.period.dueOn))
    .slice(-BILLS);
  if (last.length < FEWEST) return null;

  // Weekly bills share a month, and yearly bills share a day.
  const months = last.map(({ period }) => period.dueOn.slice(5, 7));
  const style = new Set(months).size === months.length ? "monthShort" : "short";
  const point = ({ bill, period }: BillSummary, value: number) => ({
    id: period.id,
    label:
      bill.recurrence.frequency === "yearly"
        ? period.dueOn.slice(0, 4)
        : formatLocalDate(period.dueOn, language, style),
    value,
  });
  const unit = last.at(-1)?.period.usage?.unit ?? last.find(({ period }) => period.usage)?.period.usage?.unit;
  const usage = last.flatMap((summary) => {
    const used = summary.period.usage;
    return used && used.unit === unit ? [point(summary, used.quantity)] : [];
  });
  const title = t("detail.trend", { count: last.length });

  return (
    <section className="grid gap-3">
      <SectionHeading title={title} />
      <Card className="grid gap-6">
        <TrendChart
          label={title}
          unit="peso"
          points={last.map((summary) => point(summary, summary.period.amountCentavos ?? 0))}
        />
        {unit && usage.length >= FEWEST ? (
          <div className="grid gap-2">
            <h3 className="text-body text-mute">{t("enterAmount.usage", { unit })}</h3>
            <TrendChart label={t("enterAmount.usage", { unit })} unit={unit} points={usage} />
          </div>
        ) : null}
      </Card>
    </section>
  );
}
