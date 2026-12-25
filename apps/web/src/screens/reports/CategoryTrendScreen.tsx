import { formatLocalDate, type Month } from "@listbud/domain";
import { categoryReport, firstDayOf, knownCategory, monthOf, reportMonths, usageByMonth } from "@listbud/ledger";
import {
  Card,
  EmptyState,
  ErrorNote,
  Money,
  MonthPicker,
  SectionHeading,
  SegmentedControl,
  TrendChart,
} from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { StackShell } from "@/layout/StackShell";
import { useCategoryLookup } from "@/lib/queries";
import { type Spending, useSpending } from "@/lib/reportQueries";
import { useMonthTitle } from "@/lib/useMonthTitle";
import { useToday } from "@/lib/useToday";
import { usePreferences } from "@/stores/preferences";
import { CategoryRecords } from "./CategoryRecords";
import { CategoryUsage } from "./CategoryUsage";
import { ReportsSkeleton } from "./ReportsSkeleton";
import type { TrendSearch } from "./reportSearch";

type Props = { categoryId: string; search: TrendSearch };

/** M-17 */
export function CategoryTrendScreen({ categoryId, search }: Props) {
  const { t } = useTranslation(["reports", "errors"]);
  const spending = useSpending(useToday());
  const categoryOf = useCategoryLookup();
  const content = () => {
    if (spending.isError)
      return <ErrorNote message={t(spending.error.messageKey)} onRetry={() => void spending.refetch()} />;
    if (spending.isPending) return <ReportsSkeleton />;
    const id = knownCategory(categoryId, spending.data.categoryIds);
    return <CategoryTrend categoryId={id} search={search} spending={spending.data} />;
  };
  return <StackShell title={categoryOf(categoryId).name}>{content()}</StackShell>;
}

function CategoryTrend({ categoryId, search, spending }: Props & { spending: Spending }) {
  const { t } = useTranslation("reports");
  const today = useToday();
  const titleOf = useMonthTitle(today);
  const language = usePreferences((state) => state.language);
  const navigate = useNavigate({ from: "/reports/$categoryId" });
  const { name, usageUnit } = useCategoryLookup()(categoryId);
  const { entries, categoryIds, records } = spending;

  const currentMonth = monthOf(today);
  const choices = reportMonths(entries, today);
  const month = search.month && choices.includes(search.month) ? search.month : currentMonth;
  const count = search.months ?? 6;
  const report = categoryReport(entries, { categoryId, month, count, categoryIds });
  const usage = usageUnit
    ? usageByMonth({ ...records, categoryId, unit: usageUnit, months: report.months.map((total) => total.month) })
    : [];

  const shortOf = (value: Month) => formatLocalDate(firstDayOf(value), language, "monthShort");
  const show = (change: TrendSearch) =>
    void navigate({ search: (now) => ({ ...now, ...change }), replace: true, resetScroll: false });
  const trendTitle = t("trend.title", { count, month: titleOf(month) });

  return (
    <>
      <div className="grid gap-4">
        <MonthPicker
          month={month}
          months={choices}
          titleOf={titleOf}
          onChange={(next) => show({ month: next === currentMonth ? undefined : next })}
        />
        <div className="grid gap-1">
          <p>
            <Money size="stat" amount={report.spent} />
          </p>
          <p>{t(month === currentMonth ? "category.spentSoFar" : "category.spent", { month: titleOf(month) })}</p>
        </div>
      </div>

      <section className="grid gap-3">
        <SectionHeading title={trendTitle} />
        <SegmentedControl
          label={t("trend.choose")}
          hideLabel
          options={([6, 12] as const).map((value) => ({
            value: String(value),
            label: t("trend.months", { count: value }),
          }))}
          value={String(count)}
          onChange={(value) => show({ months: value === "12" ? 12 : undefined })}
        />
        <Card>
          <TrendChart
            label={trendTitle}
            unit="peso"
            points={report.months.map((total) => ({
              id: total.month,
              label: shortOf(total.month),
              value: total.amount,
            }))}
          />
        </Card>
      </section>

      {usageUnit ? <CategoryUsage usage={usage} unit={usageUnit} titleOf={titleOf} shortOf={shortOf} /> : null}

      <section className="grid gap-3">
        <SectionHeading title={t("category.records", { month: titleOf(month) })} />
        {report.entries.length > 0 ? (
          <CategoryRecords
            label={t("category.records", { month: titleOf(month) })}
            entries={report.entries}
            records={records}
            categoryName={name}
            today={today}
          />
        ) : (
          <EmptyState message={t("empty.month", { month: titleOf(month) })} />
        )}
      </section>
    </>
  );
}
