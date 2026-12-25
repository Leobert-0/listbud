import type { Month } from "@listbud/domain";
import { firstDayOf, monthOf, monthReport, reportMonths } from "@listbud/ledger";
import { Button, CategoryBars, EmptyState, ErrorNote, MonthPicker, MonthWordmark, SectionHeading } from "@listbud/ui";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useCategoryLookup, useCurrentMember } from "@/lib/queries";
import { useSpending } from "@/lib/reportQueries";
import { useMonthTitle } from "@/lib/useMonthTitle";
import { useToday } from "@/lib/useToday";
import { ReportsSkeleton } from "./ReportsSkeleton";
import { SpendingSection } from "./SpendingSection";

/** M-16 */
export function ReportsScreen() {
  const { t } = useTranslation(["reports", "errors"]);
  const today = useToday();
  const titleOf = useMonthTitle(today);
  const { month: wanted } = useSearch({ from: "/_tabs/reports/" });
  const navigate = useNavigate({ from: "/reports/" });
  const spending = useSpending(today);
  const categoryOf = useCategoryLookup();
  const member = useCurrentMember();

  if (spending.isError)
    return <ErrorNote message={t(spending.error.messageKey)} onRetry={() => void spending.refetch()} />;
  if (spending.isPending || !member) return <ReportsSkeleton />;

  const { entries, categoryIds } = spending.data;
  if (entries.length === 0) {
    return (
      <EmptyState
        message={t("empty.none")}
        action={
          member.role === "viewer" ? null : (
            <Button variant="slate" asChild>
              <Link to="/expenses/new">{t("empty.action")}</Link>
            </Button>
          )
        }
      />
    );
  }

  const currentMonth = monthOf(today);
  const months = reportMonths(entries, today);
  const month = wanted && months.includes(wanted) ? wanted : currentMonth;
  const { byCategory, ...facts } = monthReport(entries, { month, today, categoryIds });
  const open = (next: Month) =>
    // Like a filter: back leaves the tab, and the page stays where it is.
    void navigate({ search: next === currentMonth ? {} : { month: next }, replace: true, resetScroll: false });

  return (
    <>
      <MonthPicker month={month} months={months} titleOf={titleOf} onChange={open} />
      <SpendingSection {...facts} today={today} onSelect={open} />
      {byCategory.categories.length > 0 ? (
        <section className="grid gap-3">
          <SectionHeading title={t("byCategory")} />
          <CategoryBars
            label={t("byCategory")}
            rows={byCategory.categories.map(({ categoryId, ...sum }) => ({
              id: categoryId,
              category: categoryOf(categoryId),
              ...sum,
            }))}
            smaller={byCategory.smaller}
            onSelect={(categoryId) =>
              void navigate({
                to: "/reports/$categoryId",
                params: { categoryId },
                search: month === currentMonth ? {} : { month },
              })
            }
          />
        </section>
      ) : (
        <EmptyState message={t("empty.month", { month: titleOf(month) })} />
      )}
      <MonthWordmark month={firstDayOf(month)} />
    </>
  );
}
