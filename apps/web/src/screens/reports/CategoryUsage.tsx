import type { Month, Usage } from "@listbud/domain";
import type { MonthUsage } from "@listbud/ledger";
import { Card, Money, TrendChart } from "@listbud/ui";
import { Trans, useTranslation } from "react-i18next";

/** One point is not a trend. */
const FEWEST = 2;

type Props = {
  /** Oldest first. Only the months that have a usage. */
  usage: readonly MonthUsage[];
  unit: Usage["unit"];
  titleOf: (month: Month) => string;
  shortOf: (month: Month) => string;
};

/** What was used and what one unit cost, for electricity and water. The title is the latest of them. */
export function CategoryUsage({ usage, unit, titleOf, shortOf }: Props) {
  const { t } = useTranslation("reports");
  const latest = usage.at(-1);
  if (!latest) return null;
  const point = (month: Month, value: number) => ({ id: month, label: shortOf(month), value });
  const prices = usage.flatMap(({ month, perUnit }) => (perUnit === null ? [] : [point(month, perUnit)]));
  const charts = [
    { label: t("usage.used", { unit }), unit, points: usage.map(({ month, quantity }) => point(month, quantity)) },
    { label: t("usage.price", { unit }), unit: "peso" as const, points: prices },
  ].filter(({ points }) => points.length >= FEWEST);
  return (
    <section className="grid gap-3">
      <div className="grid gap-1">
        <h2 className="text-heading-md">
          {t("usage.title", { quantity: latest.quantity, unit, month: titleOf(latest.month) })}
        </h2>
        {latest.perUnit === null ? null : (
          <p>
            <Trans
              t={t}
              i18nKey="usage.perUnit"
              values={{ unit }}
              components={{ amount: <Money amount={latest.perUnit} /> }}
            />
          </p>
        )}
      </div>
      {charts.length > 0 ? (
        <Card className="grid gap-6">
          {charts.map((chart) => (
            <div key={chart.unit} className="grid gap-2">
              <h3 className="text-body text-mute">{chart.label}</h3>
              <TrendChart {...chart} />
            </div>
          ))}
        </Card>
      ) : null}
    </section>
  );
}
