import { formatLocalDate } from "@listbud/domain";
import { billMonths, firstDayOf } from "@listbud/ledger";
import { Button, ChipGroup, EmptyState, ErrorNote, GroupedList, ListGroup } from "@listbud/ui";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useBills, useCategoryLookup, useCurrentMember } from "@/lib/queries";
import { useToday } from "@/lib/useToday";
import { usePreferences } from "@/stores/preferences";
import { BillSummaryRow } from "./BillSummaryRow";
import { BillsSkeleton } from "./BillsSkeleton";
import { type BillFilter, billFilters } from "./billFilter";
import { StillToPayLine } from "./StillToPayLine";

/** M-05 */
export function BillsScreen() {
  const { t } = useTranslation(["bills", "errors"]);
  const language = usePreferences((state) => state.language);
  const today = useToday();
  const { status: filter = "all" } = useSearch({ from: "/_tabs/bills/" });
  const navigate = useNavigate({ from: "/bills/" });
  const bills = useBills(today);
  const categoryOf = useCategoryLookup();
  const member = useCurrentMember();

  if (bills.isError) return <ErrorNote message={t(bills.error.messageKey)} onRetry={() => void bills.refetch()} />;
  if (bills.isPending || !member) return <BillsSkeleton />;

  const { summaries, toPay } = bills.data;
  if (summaries.length === 0) {
    return (
      <EmptyState
        message={t("empty.none")}
        action={
          member.role === "viewer" ? null : (
            <Button variant="slate" asChild>
              <Link to="/bills/new">{t("empty.action")}</Link>
            </Button>
          )
        }
      />
    );
  }

  const show = (next: BillFilter) =>
    // A filter is not a screen: back leaves the tab, and the page stays where it is.
    void navigate({ search: next === "all" ? {} : { status: next }, replace: true, resetScroll: false });
  const shown = filter === "all" ? summaries : summaries.filter(({ status }) => status === filter);
  const monthTitle = (month: string) => {
    const name = formatLocalDate(firstDayOf(month), language, "monthLong");
    const year = month.slice(0, 4);
    return year === today.slice(0, 4) ? name : `${name} ${year}`;
  };

  return (
    <>
      <StillToPayLine toPay={toPay} today={today} />
      <div className="grid gap-4">
        <ChipGroup
          label={t("filter.label")}
          hideLabel
          layout="scroll"
          options={billFilters.map((value) => ({
            value,
            label: value === "all" ? t("filter.all") : t(`status.${value}`),
          }))}
          value={filter}
          onChange={show}
        />
        {shown.length === 0 ? (
          <EmptyState
            message={t("empty.noMatch")}
            action={
              <Button variant="slate" onClick={() => show("all")}>
                {t("filter.clear")}
              </Button>
            }
          />
        ) : (
          <GroupedList>
            {billMonths(shown, today).map(({ month, summaries: own }) => (
              <ListGroup key={month} title={monthTitle(month)}>
                {own.map((summary) => (
                  <BillSummaryRow key={summary.period.id} summary={summary} categoryOf={categoryOf} today={today} />
                ))}
              </ListGroup>
            ))}
          </GroupedList>
        )}
      </div>
    </>
  );
}
