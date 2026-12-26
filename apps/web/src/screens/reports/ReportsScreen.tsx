import type { Month } from "@listbud/domain";
import { budgetUse, firstDayOf, monthOf, monthReport, reportMonths } from "@listbud/ledger";
import { Button, CategoryBars, EmptyState, ErrorNote, MonthPicker, MonthWordmark, SectionHeading } from "@listbud/ui";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { TABLE_ROOM, useRoom } from "@/layout/room";
import { useCategoryLookup, useCurrentMember } from "@/lib/queries";
import { useSpending } from "@/lib/reportQueries";
import { useMonthTitle } from "@/lib/useMonthTitle";
import { useOpenRecord } from "@/lib/useOpenRecord";
import { useTabSearch } from "@/lib/useTabSearch";
import { useToday } from "@/lib/useToday";
import { BudgetList } from "@/screens/budgets/BudgetList";
import { ReportsSkeleton } from "./ReportsSkeleton";
import { SpendingSection } from "./SpendingSection";

/** M-16, and W-06 where there is room */
export function ReportsScreen() {
  const { t } = useTranslation(["reports", "errors", "budgets"]);
  const today = useToday();
  const titleOf = useMonthTitle(today);
  const { id: openId, month: openMonth } = useOpenRecord("categoryId");
  const { month: tabMonth } = useTabSearch("/reports");
  // A category beside the list is about the same month as the list.
  const wanted = openId ? openMonth : tabMonth;
  const isWide = useRoom() >= TABLE_ROOM;
  const count = isWide ? 12 : 6;
  const navigate = useNavigate();
  const spending = useSpending(today);
  const categoryOf = useCategoryLookup();
  const member = useCurrentMember();

  if (spending.isError)
    return <ErrorNote message={t(spending.error.messageKey)} onRetry={() => void spending.refetch()} />;
  if (spending.isPending || !member) return <ReportsSkeleton />;

  const { entries, categoryIds, budgets } = spending.data;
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
  const months = reportMonths(entries, today, count);
  const month = wanted && months.includes(wanted) ? wanted : currentMonth;
  const { byCategory, ...facts } = monthReport(entries, { month, today, categoryIds, count });
  const uses = budgetUse(budgets, entries, { month, categoryIds });
  const inMonth = month === currentMonth ? {} : { month };
  const open = (next: Month) => {
    // Like a filter: back leaves the tab, and the page stays where it is.
    const options = { replace: true, resetScroll: false };
    const change = { month: next === currentMonth ? undefined : next };
    if (openId) {
      const params = { categoryId: openId };
      void navigate({ ...options, to: "/reports/$categoryId", params, search: (now) => ({ ...now, ...change }) });
    } else void navigate({ ...options, to: "/reports", search: change });
  };

  return (
    <>
      <MonthPicker month={month} months={months} titleOf={titleOf} onChange={open} />
      <SpendingSection {...facts} today={today} onSelect={open} />
      <div className="grid items-start gap-8 @min-[55rem]:grid-cols-12">
        <div className="grid @min-[55rem]:col-span-7">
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
                selectedId={openId}
                onSelect={(categoryId) =>
                  void navigate({
                    to: "/reports/$categoryId",
                    params: { categoryId },
                    search: inMonth,
                    replace: openId !== undefined,
                  })
                }
              />
            </section>
          ) : (
            <EmptyState message={t("empty.month", { month: titleOf(month) })} />
          )}
        </div>
        <div className="grid empty:hidden @min-[55rem]:col-span-5">
          {uses.length > 0 ? (
            <section className="grid gap-3">
              <SectionHeading title={t("budgets:title")} />
              <BudgetList uses={uses} onPress={() => void navigate({ to: "/budgets", search: inMonth })} />
            </section>
          ) : member.role === "owner" ? (
            <section className="grid gap-3">
              <SectionHeading title={t("budgets:title")} />
              <EmptyState
                message={t("budgets:empty.none")}
                action={
                  <Button variant="slate" asChild>
                    <Link to="/budgets" search={inMonth}>
                      {t("budgets:empty.action")}
                    </Link>
                  </Button>
                }
              />
            </section>
          ) : null}
        </div>
      </div>
      <MonthWordmark month={firstDayOf(month)} variant={isWide ? "full" : "short"} />
    </>
  );
}
