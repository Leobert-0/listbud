import { type BillMonth, billMonths } from "@listbud/ledger";
import { Button, ChipGroup, EmptyState, ErrorNote, GroupedList, ListGroup, ShowMore } from "@listbud/ui";
import { Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { TABLE_ROOM, useRoom } from "@/layout/room";
import { useBills, useCategoryLookup, useCurrentMember } from "@/lib/queries";
import { useListParts } from "@/lib/useListParts";
import { useMonthTitle } from "@/lib/useMonthTitle";
import { useTabSearch } from "@/lib/useTabSearch";
import { useToday } from "@/lib/useToday";
import { BillSummaryRow } from "./BillSummaryRow";
import { BillsSkeleton } from "./BillsSkeleton";
import { BillsTable } from "./BillsTable";
import { type BillFilter, billFilters } from "./billFilter";
import { StillToPayLine } from "./StillToPayLine";

const mainColumns = ["name", "due", "toPay", "status"] as const;
const allColumns = ["name", "category", "due", "amount", "left", "status"] as const;
const ALL_COLUMNS_ROOM = 48;
const sumOf = (months: readonly BillMonth[]) => months.reduce((rows, { summaries }) => rows + summaries.length, 0);

/** M-05, and W-03 where there is room for a table */
export function BillsScreen() {
  const { t } = useTranslation(["bills", "errors"]);
  const today = useToday();
  const monthTitle = useMonthTitle(today);
  const { status: filter = "all" } = useTabSearch("/bills");
  const navigate = useNavigate();
  const bills = useBills(today);
  const categoryOf = useCategoryLookup();
  const member = useCurrentMember();
  const room = useRoom();
  const all = bills.data?.summaries ?? [];
  const matches = filter === "all" ? all : all.filter(({ status }) => status === filter);
  const months = billMonths(matches, today);
  const { shown, showMore } = useListParts(months, {
    list: "bills",
    of: filter,
    rowsIn: ({ summaries }) => summaries.length,
  });

  if (bills.isError) return <ErrorNote message={t(bills.error.messageKey)} onRetry={() => void bills.refetch()} />;
  if (bills.isPending || !member) return <BillsSkeleton />;

  const { toPay } = bills.data;
  if (all.length === 0) {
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
    void navigate({ to: "/bills", search: next === "all" ? {} : { status: next }, replace: true, resetScroll: false });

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
        {matches.length > 0 && room >= TABLE_ROOM ? (
          <BillsTable
            label={t("title")}
            summaries={months.flatMap(({ summaries }) => summaries)}
            columns={room >= ALL_COLUMNS_ROOM ? allColumns : mainColumns}
            today={today}
            rowsShown={sumOf(shown)}
          />
        ) : matches.length === 0 ? (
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
            {shown.map(({ month, summaries: own }) => (
              <ListGroup key={month} title={monthTitle(month)}>
                {own.map((summary) => (
                  <BillSummaryRow key={summary.period.id} summary={summary} categoryOf={categoryOf} today={today} />
                ))}
              </ListGroup>
            ))}
          </GroupedList>
        )}
        {showMore ? <ShowMore key={shown.length} onShow={showMore} /> : null}
      </div>
    </>
  );
}
